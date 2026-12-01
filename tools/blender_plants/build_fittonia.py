"""Build the isolated, meter-scale Fittonia pilot with Blender 5.2."""

import argparse
import json
import math
import struct
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "blender"))
from build_monstera import empty, material, pose_track


SIZE = 1024
CLIPS = ("Idle", "Notice", "Curious", "Concerned", "Relieved", "Celebrate")


def ray(angle):
    return Vector((math.cos(angle), math.sin(angle), 0))


def atlas(index, u, v):
    return ((index % 6 + .042 + .916 * u) / 6, (index // 6 + .042 + .916 * v) / 6)


class Tissue:
    def __init__(self):
        self.rest = []
        self.wilt = []
        self.uv = []
        self.faces = []
        self.weight = []

    def surface(self, points, wilted, coords, rows, columns, *, welded_seam=False, reverse=False, weights=None):
        start = len(self.rest)
        stride = columns - int(welded_seam)
        for i in range(rows + 1):
            sample = slice(i * columns, i * columns + stride)
            self.rest.extend(points[sample])
            self.wilt.extend(wilted[sample])
            self.weight.extend(weights[sample] if weights is not None else [0] * stride)
        for i in range(rows):
            for j in range(columns - 1):
                a = start + i * stride + j
                b = start + i * stride + (j + 1) % stride
                face = (a, b, b + stride, a + stride)
                uv_start = i * columns + j
                uv = (coords[uv_start], coords[uv_start + 1],
                      coords[uv_start + columns + 1], coords[uv_start + columns])
                self.faces.append(face[::-1] if reverse else face)
                self.uv.extend(uv[::-1] if reverse else uv)

    def object(self, name, material, parent=None):
        data = bpy.data.meshes.new(name)
        data.from_pydata(self.rest, [], self.faces)
        if data.validate():
            raise ValueError(f"Invalid source mesh {name}")
        data.update()
        assert min(face.area for face in data.polygons) > 1e-12
        uv = data.uv_layers.new(name="PBR atlas")
        for polygon in data.polygons:
            polygon.use_smooth = True
            for loop_id in polygon.loop_indices:
                uv.data[loop_id].uv = self.uv[loop_id]
        bend = data.color_attributes.new(name="Bend weights", type="FLOAT_COLOR", domain="POINT")
        for weight, color in zip(self.weight, bend.data):
            color.color = (weight, 0, 0, 1)
        data.materials.append(material)
        obj = bpy.data.objects.new(name, data)
        bpy.context.collection.objects.link(obj)
        obj.parent = parent
        return obj


def tube(tissue, curve, wilt, radius, tile, length=6, sides=7):
    coords, points, wilted, weights = [], [], [], []
    for i in range(length + 1):
        t = i / length
        point = curve(t)
        axis = (curve(min(1, t + .03)) - curve(max(0, t - .03))).normalized()
        side = axis.cross(Vector((0, 1, 0))).normalized()
        up = axis.cross(side).normalized()
        for j in range(sides + 1):
            a = math.tau * j / sides
            offset = radius * (1 - .62 * t) * (side * math.cos(a) + up * math.sin(a))
            points.append(point + offset)
            wilted.append(wilt(t) + offset)
            coords.append(((tile % 15 + .13 + .74 * j / sides) / 15, .849 + (tile // 15 + .1 + .8 * t) * .025))
            weights.append(.25 * t)
    tissue.surface(points, wilted, coords, length, sides + 1, welded_seam=True, weights=weights)


def lamina(tissue, index, base, droop_base, angle, length, breadth, lift):
    forward, side = ray(angle), ray(angle + math.pi / 2)
    points, wilted, coords, weights = [], [], [], []
    rows, across = 13, 8
    for i in range(rows + 1):
        t = i / rows
        width = breadth * (.065 + .935 * math.sin(math.pi * (.008 + .984 * t)) ** .68) * (1.15 - .30 * t)
        for j in range(across + 1):
            u = j / across
            s = 2 * u - 1
            ripple = .0009 * math.sin(t * 20 + index) * abs(s) ** 2
            dome = math.sin(math.pi * t) * (.006 - .004 * abs(s) ** 1.5)
            fan = side * (s * width + .0019 * math.sin(math.pi * t + index) * t)
            point = base + forward * length * t + fan
            point.z += lift * t + dome + ripple
            sad = droop_base + forward * length * (.91 * t - .23 * t * t) + fan * (1 - .28 * t)
            sad.z += .002 * t - (.039 + .006 * (index % 3)) * t ** 1.3 + dome * .4 + ripple
            # Give the rim clearance without flattening multiple blades onto
            # the same plane. Petiole insertion is fixed at t=0.
            radius = math.hypot(sad.x, sad.y)
            rim = .010 * math.exp(-((radius - .058) / .010) ** 2)
            clearance = .073 + rim + .00035 * index + .004 * math.sin(math.pi * t) * (1 - .35 * abs(s))
            near_pot = math.exp(-(max(0, radius - .062) / .010) ** 2)
            gap = sad.z - clearance
            sad.z += .5 * (math.hypot(gap, .003) - gap) * near_pot * (1 - math.exp(-35 * t))
            points.append(point)
            wilted.append(sad)
            coords.append(atlas(index, u, t))
            weights.append(.20 + .8 * t)
    tissue.surface(points, wilted, coords, rows, across + 1, reverse=True, weights=weights)


def foliage():
    tissue = Tissue()
    leaf = 0
    for i in range(9):
        angle = i * 2.39996
        lateral = ray(angle)
        origin = lateral * (.007 + .004 * (i % 3)) + Vector((0, 0, .067))
        radius = .034 + .010 * (i % 3)
        rise = .040 + .016 * ((i * 2) % 4)

        def stem(t):
            return origin + lateral * radius * (t ** 1.4) + Vector((0, 0, rise * t ** .72))

        def wilted_stem(t):
            return origin + lateral * radius * (1.31 * t ** 1.4) + Vector((0, 0, rise * t ** .72 * .55))

        tube(tissue, stem, wilted_stem, .0023, i * 4, length=8)
        for j, (t, spread) in enumerate(((.43, 1.29), (.45, -1.29), (.99, .22 if i % 2 else -.22))):
            azimuth = angle + spread + .18 * math.sin(i)
            if i == 0 and j == 0:
                azimuth -= .12
            outward = ray(azimuth)
            anchor, sad_anchor = stem(t), wilted_stem(t)
            length = .007 + .002 * j

            def petiole(s):
                return anchor + outward * length * s + Vector((0, 0, .004 * s))

            def wilted_petiole(s):
                return sad_anchor + outward * length * s + Vector((0, 0, -.003 * s))

            tube(tissue, petiole, wilted_petiole, .00145, i * 4 + j + 1, length=4, sides=6)
            lamina(tissue, leaf, petiole(1), wilted_petiole(1), azimuth,
                   .053 + .007 * ((i + j) % 4), .0215 + .002 * ((i + j * 2) % 4),
                   .005 + .009 * ((i * 2 + j) % 4))
            leaf += 1
    return tissue


def planter():
    data = Tissue()
    ring = 44
    profile = ((.0001, 0), (.043, 0), (.047, .002), (.050, .010), (.059, .068),
               (.062, .072), (.062, .079), (.059, .081), (.055, .079), (.054, .066),
               (.047, .012), (.0001, .0125))
    points, uv = [], []
    for i, (radius, z) in enumerate(profile):
        for j in range(ring + 1):
            point = ray(math.tau * j / ring) * radius
            point.z = z
            points.append(point)
            uv.append((.045 + .56 * j / ring, .955 + .036 * i / (len(profile) - 1)))
    data.surface(points, points, uv, len(profile) - 1, ring + 1, welded_seam=True)
    # Soil is the same texture atlas and draw, but its own UV island.
    for i, radius in enumerate((.0001, .024, .051, .0545)):
        points = [ray(math.tau * j / ring) * radius for j in range(ring + 1)]
        for point in points:
            point.z = .0719 - .0024 * (i / 3) + .001 * math.cos(82 * point.x) * math.sin(95 * point.y)
        if not i:
            rings = []
            uv = []
        rings.extend(points)
        uv.extend((.69 + 1.03 * point.x, .966 + .31 * point.y) for point in points)
    data.surface(rings, rings, uv, 3, ring + 1, welded_seam=True, reverse=True)
    return data


def maps():
    albedo = np.empty((SIZE, SIZE, 4), np.float32)
    albedo[:] = (.34, .26, .181, 1)
    normal = np.zeros_like(albedo)
    normal[:] = (.5, .5, 1, 1)
    orm = np.empty_like(albedo)
    orm[:] = (1, .59, 0, 1)
    # High-, middle- and fine-order veins share a curved chart. The finest lines
    # bridge neighboring main laterals so they read as reticulation at leaf scale.
    for index in range(27):
        x0, x1 = (index % 6) * SIZE // 6, (index % 6 + 1) * SIZE // 6
        y0, y1 = (index // 6) * SIZE // 6, (index // 6 + 1) * SIZE // 6
        x, y = np.meshgrid(np.linspace(0, 1, x1 - x0), np.linspace(0, 1, y1 - y0))
        u, v = (x - .042) / .916, (y - .042) / .916
        wave = .024 * np.sin(v * 5.1 + index * .43)
        side = np.clip(abs(2 * (u - .5 - wave)), 0, 1.2)
        center = np.exp(-(side / (.018 + .012 * (1 - v))) ** 2)
        primary = np.zeros_like(u)
        for row in range(6):
            base = .14 + row * .135 + .028 * np.sign(u - .5)
            s = v - base - (.165 + .013 * row) * side - .088 * side ** 2
            primary = np.maximum(primary, np.exp(-(s / (.007 + .009 * (1 - np.minimum(side, 1)))) ** 2))
        polar_v = v - .24 * side - .08 * side ** 2
        wavy_u = side + .036 * np.sin(v * 46 + side * 17 + index)
        ribs = (abs(np.sin(18 * math.pi * polar_v + wavy_u * 2.2)) < .19).astype(float)
        links = np.exp(-(np.sin(5 * math.pi * wavy_u + .41 * np.sin(polar_v * 45)) / .13) ** 2)
        fine = np.maximum(links * .22, ribs * .12) * np.clip(1.13 - side, 0, 1) * (side > .08)
        margin = np.clip((.88 - side) * 4, 0, 1)
        vein = np.clip(np.maximum(center * .98, primary * .80 * margin) + fine, 0, 1)
        mottling = .027 * np.sin(27 * u + 17 * v + index) + .025 * np.sin(12 * u - 20 * v)
        mottling += .041 * np.sin(math.pi * np.clip(v, 0, 1)) - .061 * np.maximum(0, side - .4)
        pigment = np.array((.052, .154, .083)) + mottling[..., None] * .65 + .005 * (index % 4)
        pink = np.array((.668, .205 + .012 * (index % 3), .287 + .020 * (index % 3)))
        albedo[y0:y1, x0:x1, :3] = np.clip(pigment * (1 - vein[..., None]) + pink * vein[..., None], 0, 1)
        height = .21 * center + .16 * primary * margin + .035 * fine + mottling * .26
        dv, du = np.gradient(height)
        vec = np.stack((-du * 1.1, -dv * 1.2, np.ones_like(du)), axis=-1)
        normal[y0:y1, x0:x1, :3] = .5 + .5 * vec / np.linalg.norm(vec, axis=-1, keepdims=True)
        orm[y0:y1, x0:x1, 1] = .57 - .07 * vein + .04 * mottling

    a = np.arange(SIZE, dtype=np.float32) / SIZE
    u, v = np.meshgrid(a, a)
    mineral = .021 * np.sin(u * 490) * np.sin(v * 320) + .02 * np.sin(v * 76 + u * 61)
    clay = (v > .946) & (u < .62)
    albedo[clay, :3] = np.array((.362, .218, .121)) + mineral[clay, None]
    albedo[clay & (v > .972) & (v < .981), :3] += .02
    soil = (v > .946) & (u >= .62)
    albedo[soil, :3] = np.clip(np.array((.095, .055, .032)) + 1.4 * mineral[soil, None], 0, 1)
    stalks = (v > .841) & (v < .925)
    albedo[stalks, :3] = np.array((.142, .082, .077)) + mineral[stalks, None]
    orm[soil, 1] = .93
    orm[stalks, 1] = .57
    return albedo, normal, orm


def image(name, pixels, directory, *, data=False):
    target = bpy.data.images.new(name, width=SIZE, height=SIZE, alpha=False)
    target.colorspace_settings.name = "Non-Color" if data else "sRGB"
    target.pixels.foreach_set(np.round(pixels * 255).astype(np.float32).ravel() / 255)
    target.filepath_raw = str(directory / f"{name}.png")
    target.file_format = "PNG"
    target.save()
    target.pack()
    return target


def bake_ao(scene, sample_material, objects):
    target = bpy.data.images.new("Fittonia AO bake", width=SIZE, height=SIZE, alpha=False)
    target.colorspace_settings.name = "Non-Color"
    texture = sample_material.node_tree.nodes.new("ShaderNodeTexImage")
    texture.image = target
    sample_material.node_tree.nodes.active = texture
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.render.bake.margin = 3
    status = bpy.ops.object.bake(type="AO")
    if status != {"FINISHED"}:
        raise RuntimeError(f"AO bake failed: {status}")
    pixels = np.empty(SIZE * SIZE * 4, dtype=np.float32)
    target.pixels.foreach_get(pixels)
    sample_material.node_tree.nodes.remove(texture)
    bpy.data.images.remove(target)
    return pixels.reshape(SIZE, SIZE, 4)[:, :, 0]


def link_pbr(mat, albedo, normal, orm):
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    for image_data, socket in ((albedo, "Base Color"), (normal, "Normal"), (orm, "ORM")):
        tex = nodes.new("ShaderNodeTexImage")
        tex.label = socket
        tex.image = image_data
        if socket == "Base Color":
            links.new(tex.outputs["Color"], shader.inputs[socket])
        elif socket == "Normal":
            tangent = nodes.new("ShaderNodeNormalMap")
            links.new(tex.outputs["Color"], tangent.inputs["Color"])
            links.new(tangent.outputs["Normal"], shader.inputs[socket])
        else:
            channels = nodes.new("ShaderNodeSeparateColor")
            links.new(tex.outputs["Color"], channels.inputs["Color"])
            links.new(channels.outputs["Green"], shader.inputs["Roughness"])
            links.new(channels.outputs["Blue"], shader.inputs["Metallic"])
            group = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
            group.interface.new_socket(name="Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
            node = nodes.new("ShaderNodeGroup")
            node.node_tree = group
            links.new(channels.outputs["Red"], node.inputs["Occlusion"])


def lighting(scene):
    scene.world = bpy.data.worlds.new("Neutral matte studio")
    scene.world.use_nodes = True
    background = next(node for node in scene.world.node_tree.nodes if node.type == "BACKGROUND")
    background.inputs["Color"].default_value = (.77, .79, .78, 1)
    background.inputs["Strength"].default_value = .28
    scene.render.film_transparent = False
    scene.render.resolution_x = scene.render.resolution_y = 512
    scene.render.resolution_percentage = 100
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    for name, position, power, size in (("Key softbox", (-.29, -.27, .42), 13, .39),
                                         ("Fill softbox", (.32, -.14, .31), 6, .35),
                                         ("Rim softbox", (.06, .27, .41), 12, .22)):
        light_data = bpy.data.lights.new(name, "AREA")
        light_data.energy, light_data.shape, light_data.size = power, "DISK", size
        light = bpy.data.objects.new(name, light_data)
        bpy.context.collection.objects.link(light)
        light.location = position
        light.rotation_euler = (-light.location).to_track_quat("-Z", "Y").to_euler()
    ground = material("Neutral studio background", "939590", .89)
    bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, -.00008))
    bpy.context.object.data.materials.append(ground)
    lens = bpy.data.cameras.new("Review camera")
    lens.type, lens.ortho_scale = "ORTHO", .36
    lens.clip_start = .001
    camera = bpy.data.objects.new("Review camera", lens)
    bpy.context.collection.objects.link(camera)
    scene.camera = camera
    return camera


def build(package, renders):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.render.fps = 24
    scene.render.threads_mode, scene.render.threads = "FIXED", 4
    source = package / "source"
    runtime = package / "runtime"
    textures = package / "textures"
    for folder in (source, runtime, textures, renders):
        folder.mkdir(parents=True, exist_ok=True)

    root = empty("fittonia_pilot")
    leaf_group = empty("leaf_group", root)
    tissue = foliage()
    pot_source = planter()
    mat = material("Fittonia botanical PBR atlas", "ffffff", .6)
    canopy = tissue.object("Fittonia living canopy", mat, leaf_group)
    base = pot_source.object("Stoneware and potting mix", mat, root)
    albedo, normal, orm = maps()
    ao = bake_ao(scene, mat, (canopy, base))
    # Blender's clear pixels are outside UV charts, including atlas padding.
    orm[:, :, 0] = np.where(ao > .01, np.clip(.21 + .79 * ao, 0, 1), 1)
    link_pbr(mat, image("albedo", albedo, textures), image("normal", normal, textures, data=True),
             image("orm", orm, textures, data=True))
    canopy.shape_key_add(name="Basis")
    droop = canopy.shape_key_add(name="wilt_droop")
    droop.data.foreach_set("co", np.asarray(tissue.wilt, dtype=np.float32).ravel())
    droop.value = 0.0
    droop.slider_max = 1
    for index, label in enumerate(CLIPS):
        speed = 73 if label == "Idle" else 37
        lean = (.011, .022, .027, .017, .016, .031)[index]
        pose_track(leaf_group, label, "rotation_euler", [
            (1, (0, 0, 0)), (round(speed / 3), (0, 0, lean)),
            (round(speed * 2 / 3), (0, 0, -.71 * lean)), (speed, (0, 0, 0)),
        ])

    bpy.ops.object.select_all(action="DESELECT")
    for obj in (root, leaf_group, canopy, base):
        obj.select_set(True)
    for track in leaf_group.animation_data.nla_tracks:
        track.mute = False
    bpy.context.view_layer.objects.active = root
    glb = runtime / "fittonia-pilot.glb"
    status = bpy.ops.export_scene.gltf(
        filepath=str(glb), export_format="GLB", use_selection=True, export_texcoords=True,
        export_normals=True, export_tangents=False, export_materials="EXPORT", export_morph=True,
        export_animations=True, export_animation_mode="NLA_TRACKS", export_frame_range=False,
        export_morph_animation=False, export_vertex_color="NONE", export_image_format="WEBP",
        export_image_quality=92,
    )
    if status != {"FINISHED"}:
        raise RuntimeError(f"Failed to export pilot GLB: {status}")
    for track in leaf_group.animation_data.nla_tracks:
        track.mute = True
    droop.value = 0.0
    scene.frame_set(1)
    camera = lighting(scene)
    target = Vector((0, 0, .084))

    def camera_at(position, aim=target, width=.36):
        camera.location = position
        camera.rotation_euler = (aim - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = width

    angles = {"front": (0, -.61, .211), "iso_45": (.333, -.47, .365), "top": (0, 0, .62)}
    camera_at(angles["iso_45"])
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(source / "fittonia-pilot.blend"))
    for name, position in angles.items():
        camera_at(position)
        scene.render.filepath = str(renders / f"fittonia-{name}.png")
        bpy.ops.render.render(write_still=True)
    camera_at((.06, -.29, .40), Vector((.003, -.082, .128)), .128)
    scene.render.filepath = str(renders / "fittonia-veins.png")
    bpy.ops.render.render(write_still=True)
    camera_at(angles["iso_45"])
    droop.value = 1.0
    scene.render.filepath = str(renders / "fittonia-wilt.png")
    bpy.ops.render.render(write_still=True)
    droop.value = 0.0
    scene.render.resolution_percentage = 63
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 86
    scene.render.filepath = str(runtime / "fittonia-pilot-preview.webp")
    bpy.ops.render.render(write_still=True)

    payload = glb.read_bytes()
    length = struct.unpack_from("<I", payload, 12)[0]
    document = json.loads(payload[20:20 + length])
    primitives = [primitive for mesh_spec in document["meshes"] for primitive in mesh_spec["primitives"]]
    triangles = sum(document["accessors"][primitive["indices"]]["count"] // 3 for primitive in primitives)
    names = [name for mesh_spec in document["meshes"] for name in mesh_spec.get("extras", {}).get("targetNames", [])]
    print(f"FITTONIA METRICS {len(payload)} bytes, {triangles} triangles, {len(primitives)} primitives, {names}", flush=True)
    assert 3000 <= triangles <= 10000 and len(primitives) <= 5 and len(payload) < 2_500_000
    assert names == ["wilt_droop"]
    assert all(not any(mesh_spec.get("weights", [])) for mesh_spec in document["meshes"]), "Morph defaults must be neutral"
    assert {clip["name"] for clip in document["animations"]} == set(CLIPS)
    assert len(document["images"]) == 3
    assert all("TEXCOORD_0" in primitive["attributes"] for primitive in primitives)
    assert document["materials"][0].get("occlusionTexture"), "Missing packed occlusion link"
    (package / "spec.json").write_text(json.dumps({
        "id": "fittonia-pilot", "speciesId": "Fittonia albivenis", "acceptedName": "Fittonia albivenis",
        "commonName": "Pink-vein Nerve Plant", "rank": "species", "version": 1,
        "archetype": "compact_terrestrial_bush", "status": "AUTHORED", "visualReview": "awaiting-owner-review",
        "source": "assets/characters/fittonia-pilot/source/fittonia-pilot.blend",
        "runtime": "assets/characters/fittonia-pilot/runtime/fittonia-pilot.glb",
        "thumbnail": "assets/characters/fittonia-pilot/runtime/fittonia-pilot-preview.webp",
        "identitySources": ["https://powo.science.kew.org/taxon/105033-2", "https://plants.ces.ncsu.edu/plants/fittonia-albivenis/"],
        "provenance": "Original parametric geometry and texture art with Cycles-baked occlusion. Morph is illustrative.",
        "clips": CLIPS, "morphTargets": names, "glbBytes": len(payload), "triangles": triangles,
        "runtimePrimitives": len(primitives), "textureDimensions": [SIZE, SIZE], "textureFormat": "WebP",
        "textureEncoding": "Blender glTF exporter, WebP quality 92",
        "externalOptimizer": None,
        "blender": bpy.app.version_string,
    }, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--package", type=Path, required=True)
    parser.add_argument("--renders", type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    build(args.package.resolve(), args.renders.resolve())
