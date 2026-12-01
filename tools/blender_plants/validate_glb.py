"""Check the mobile export contract before publishing a Yangon companion."""

import argparse
import json
from pathlib import Path
import struct


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_glb(path):
    content = path.read_bytes()
    signature, version, total_length, json_length, json_tag = struct.unpack_from('<4sIII4s', content)
    require(signature == b'glTF' and version == 2 and total_length == len(content), "Invalid GLB 2 header")
    require(json_tag == b'JSON', "Missing glTF JSON chunk")
    end = 20 + json_length
    binary_length, binary_tag = struct.unpack_from('<I4s', content, end)
    require(binary_tag == b'BIN\0' and end + 8 + binary_length == len(content), "Invalid GLB BIN chunk")
    return json.loads(content[20:end]), memoryview(content)[end + 8:]


def dimensions(payload, media_type):
    if media_type == 'image/png':
        require(payload[:8] == b'\x89PNG\r\n\x1a\n', "Invalid embedded PNG")
        return struct.unpack_from('>II', payload, 16)
    if media_type == 'image/webp':
        require(payload[:4] == b'RIFF' and payload[8:12] == b'WEBP', "Invalid embedded WebP")
        chunk = bytes(payload[12:16])
        if chunk == b'VP8X':
            return tuple(1 + int.from_bytes(payload[i:i + 3], 'little') for i in (24, 27))
        if chunk == b'VP8L':
            packed = struct.unpack_from('<I', payload, 21)[0]
            return 1 + (packed & 0x3FFF), 1 + ((packed >> 14) & 0x3FFF)
        require(chunk == b'VP8 ' and payload[23:26] == b'\x9d\x01\x2a', "Invalid embedded WebP frame")
        return tuple(value & 0x3FFF for value in struct.unpack_from('<HH', payload, 26))
    raise ValueError(f"Unsupported PBR image format: {media_type}")


def default_scene_nodes(doc):
    nodes = doc['nodes']
    scene_index = doc.get('scene', 0)
    require(0 <= scene_index < len(doc['scenes']), "Invalid default scene")
    pending = list(doc['scenes'][scene_index].get('nodes', []))
    visited = set()
    while pending:
        index = pending.pop()
        require(0 <= index < len(nodes), "Invalid scene node index")
        require(index not in visited, "Default scene contains a repeated node")
        visited.add(index)
        node = nodes[index]
        pending.extend(node.get('children', []))
        yield node


def validate(path, *, morph=None, sheen=False):
    doc, payload = read_glb(path)
    size = path.stat().st_size
    require(size < 2_500_000, f"{size:,} bytes exceeds 2.5 MB")
    meshes = doc['meshes']
    accessors = doc['accessors']
    instances = [(node, meshes[node['mesh']]) for node in default_scene_nodes(doc) if 'mesh' in node]
    primitives = [primitive for _, mesh in instances for primitive in mesh['primitives']]
    require(0 < len(primitives) <= 5, f"{len(primitives)} drawn primitives outside the 1–5 target")
    triangles = 0
    for primitive in primitives:
        require(primitive.get('mode', 4) == 4, "Expected triangle topology")
        attributes = primitive['attributes']
        require({'POSITION', 'NORMAL', 'TEXCOORD_0'} <= attributes.keys(), "Missing positions, normals, or UV0")
        positions = accessors[attributes['POSITION']]['count']
        require(accessors[attributes['NORMAL']]['count'] == positions, "Normal count mismatch")
        require(accessors[attributes['TEXCOORD_0']]['count'] == positions, "UV0 count mismatch")
        count = accessors[primitive['indices']]['count'] if 'indices' in primitive else positions
        require(count > 0 and count % 3 == 0, "Invalid triangle index count")
        triangles += count // 3
    require(3_000 <= triangles <= 10_000, f"{triangles:,} triangles outside the 3,000–10,000 target")

    formats = set()
    required_extensions = doc.get('extensionsRequired', [])

    def check_texture(texture):
        require(texture.get('texCoord', 0) == 0, "PBR texture does not use UV0")
        entry = doc['textures'][texture['index']]
        extensions = entry.get('extensions', {})
        # Garden's GLTFLoader picks WebP before the core source and has no KTX2 decoder.
        basisu = 'KHR_texture_basisu'
        require(basisu not in extensions or basisu not in required_extensions, "Garden cannot decode required KTX2 textures")
        source = extensions.get('EXT_texture_webp', entry)
        require('source' in source, "PBR texture is missing a supported image source")
        image = doc['images'][source['source']]
        view = doc['bufferViews'][image['bufferView']]
        start = view.get('byteOffset', 0)
        end = start + view['byteLength']
        require(view['buffer'] == 0 and 0 <= start < end <= len(payload), "Invalid embedded PBR image range")
        media_type = image['mimeType']
        require(dimensions(payload[start:end], media_type) == (1024, 1024), "PBR map is not 1024 × 1024")
        formats.add(media_type.split('/')[1])

    has_sheen = False
    for index in {primitive['material'] for primitive in primitives}:
        material = doc['materials'][index]
        pbr = material['pbrMetallicRoughness']
        orm = pbr['metallicRoughnessTexture']
        ao = material['occlusionTexture']
        require(orm['index'] == ao['index'], "Occlusion must use the same packed ORM map")
        for texture in (pbr['baseColorTexture'], material['normalTexture'], orm, ao):
            check_texture(texture)
        has_sheen |= 'KHR_materials_sheen' in material.get('extensions', {})
    require(not sheen or has_sheen, "Requested velvet sheen extension is missing")
    morphs = set()
    for node, mesh in instances:
        names = mesh.get('extras', {}).get('targetNames', [])
        morphs.update(names)
        if morph is None or morph not in names:
            continue
        morph_index = names.index(morph)
        weights = node.get('weights', mesh.get('weights', [0] * len(names)))
        require(len(weights) > morph_index and weights[morph_index] == 0, f"{morph} must be neutral on load")
        for primitive in mesh['primitives']:
            targets = primitive.get('targets', [])
            require(len(targets) > morph_index and 'POSITION' in targets[morph_index], f"Missing position morph {morph}")
            index = targets[morph_index]['POSITION']
            require(0 <= index < len(accessors), f"{morph} references an invalid POSITION accessor")
            target = accessors[index]
            positions = accessors[primitive['attributes']['POSITION']]
            require(target['type'] == 'VEC3' and target['count'] == positions['count'], f"{morph} POSITION accessor must match base vertices")
    if morph is not None:
        require(morph in morphs, f"Missing position morph {morph}")

    return {
        'triangles': triangles, 'draw_calls': len(primitives), 'glb_bytes': size,
        'texture_formats': sorted(formats), 'sheen': has_sheen, 'morph_targets': sorted(morphs),
        'size_warning': size > 1_500_000,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('glb', type=Path)
    parser.add_argument('--morph', help="Require a named position morph")
    parser.add_argument('--sheen', action='store_true', help="Require KHR_materials_sheen")
    args = parser.parse_args()
    try:
        result = validate(args.glb, morph=args.morph, sheen=args.sheen)
    except (ValueError, KeyError, IndexError, struct.error, OSError) as error:
        parser.exit(1, f"{args.glb}: {error}\n")
    print(json.dumps({'asset': str(args.glb), **result}))


if __name__ == '__main__':
    main()
