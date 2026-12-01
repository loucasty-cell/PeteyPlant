import copy
import json
from pathlib import Path
import struct
import tempfile
import unittest

from tools.blender_plants.validate_glb import read_glb, validate


ROOT = Path(__file__).resolve().parents[2]
FITTONIA = ROOT / 'assets/characters/fittonia-pilot/runtime/fittonia-pilot.glb'


class ValidateGlbTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.original, cls.payload = read_glb(FITTONIA)

    def setUp(self):
        self.doc = copy.deepcopy(self.original)
        self.binary = bytearray(self.payload)
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.candidate = Path(directory) / 'candidate.glb'

    def validate_candidate(self):
        metadata = json.dumps(self.doc).encode()
        metadata += b' ' * (-len(metadata) % 4)
        size = 28 + len(metadata) + len(self.binary)
        header = struct.pack('<4sIII4s', b'glTF', 2, size, len(metadata), b'JSON')
        binary_header = struct.pack('<I4s', len(self.binary), b'BIN\0')
        self.candidate.write_bytes(header + metadata + binary_header + self.binary)
        return validate(self.candidate, morph='wilt_droop')

    def wilt_primitive(self):
        for mesh in self.doc['meshes']:
            names = mesh.get('extras', {}).get('targetNames', [])
            if 'wilt_droop' in names:
                return mesh['primitives'][0], names.index('wilt_droop')
        self.fail('Fixture is missing the wilt morph')

    def test_checked_in_candidate_passes(self):
        result = validate(FITTONIA, morph='wilt_droop')
        self.assertEqual(result['texture_formats'], ['webp'])

    def test_empty_default_scene_fails(self):
        self.doc['scenes'].append({'nodes': []})
        self.doc['scene'] = len(self.doc['scenes']) - 1
        with self.assertRaisesRegex(ValueError, '0 drawn primitives'):
            self.validate_candidate()

    def test_unreachable_nodes_do_not_count_toward_draw_budget(self):
        result = validate(FITTONIA, morph='wilt_droop')
        self.doc['nodes'].extend({'mesh': 0} for _ in range(8))
        candidate = self.validate_candidate()
        self.assertEqual(candidate['draw_calls'], result['draw_calls'])
        self.assertEqual(candidate['triangles'], result['triangles'])

    def test_out_of_range_morph_accessor_fails(self):
        primitive, target_index = self.wilt_primitive()
        primitive['targets'][target_index]['POSITION'] = len(self.doc['accessors'])
        with self.assertRaisesRegex(ValueError, 'invalid POSITION accessor'):
            self.validate_candidate()

    def test_morph_vertex_count_must_match_base(self):
        primitive, target_index = self.wilt_primitive()
        accessor = primitive['targets'][target_index]['POSITION']
        self.doc['accessors'][accessor]['count'] -= 1
        with self.assertRaisesRegex(ValueError, 'must match base vertices'):
            self.validate_candidate()

    def test_ktx2_only_image_fails(self):
        # The candidate only needs the KTX2 signature and size fields to test source selection.
        header = struct.pack('<12sIIII', b'\xabKTX 20\xbb\r\n\x1a\n', 0, 1, 1024, 1024)
        view_index = len(self.doc['bufferViews'])
        self.doc['bufferViews'].append({
            'buffer': 0,
            'byteOffset': len(self.binary),
            'byteLength': len(header),
        })
        self.binary.extend(header)
        self.doc['buffers'][0]['byteLength'] = len(self.binary)
        image_index = len(self.doc['images'])
        self.doc['images'].append({'bufferView': view_index, 'mimeType': 'image/ktx2'})
        for texture in self.doc['textures']:
            texture['extensions'].pop('EXT_texture_webp')
            texture['extensions']['KHR_texture_basisu'] = {'source': image_index}
        self.doc['extensionsUsed'].remove('EXT_texture_webp')
        self.doc['extensionsUsed'].append('KHR_texture_basisu')
        self.doc['extensionsRequired'].remove('EXT_texture_webp')
        with self.assertRaisesRegex(ValueError, 'missing a supported image source'):
            self.validate_candidate()

    def test_optional_ktx2_uses_webp_fallback(self):
        for texture in self.doc['textures']:
            texture['extensions']['KHR_texture_basisu'] = {'source': 0}
        self.doc['extensionsUsed'].append('KHR_texture_basisu')
        self.assertEqual(self.validate_candidate()['texture_formats'], ['webp'])

    def test_required_ktx2_fails_even_with_webp(self):
        for texture in self.doc['textures']:
            texture['extensions']['KHR_texture_basisu'] = {'source': 0}
        self.doc['extensionsUsed'].append('KHR_texture_basisu')
        self.doc['extensionsRequired'].append('KHR_texture_basisu')
        with self.assertRaisesRegex(ValueError, 'cannot decode required KTX2'):
            self.validate_candidate()
