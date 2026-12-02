"""Build the Garden candidate from the saved Lucky Bamboo anatomy study."""

import argparse
from dataclasses import dataclass
import json
import math
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_fittonia import CLIPS, SIZE, bake_ao, empty, image, lighting, link_pbr, material, pose_track
from build_lucky_bamboo import CANE_TOP, NODES, WATERLINE, cane_point, tube_faces
from validate_glb import read_glb, validate


VESSEL_PROFILE = np.array((0, .019, .038, .056, .70, .73, .75, .77, .79, .81, .94, .97, 1))
FACE_PROFILE = (.0735, .1040)
FACE_HALF_ANGLE = .87


@dataclass
class Part:
    name: str
    pivot: Vector
    rest: list
    wilt: list
    faces: list
    uv: list


def tile(index, name):
    if name.startswith("Clear cylindrical"):
        return SIZE // 8, 6 * SIZE // 8, round(6 * SIZE / 7), SIZE
    if name == "Painted vessel face":
        return 6 * SIZE // 8, SIZE, round(6 * SIZE / 7), SIZE
    x, y = index % 8, index // 8
    return (round(x * SIZE / 8), round((x + 1) * SIZE / 8),
            round(y * SIZE / 7), round((y + 1) * SIZE / 7))


def reduced_part(obj, index, source_sides, sides, rings, pivot=None, leaf=False):
    name = obj.name
    pivot = Vector((0, 0, 0)) if pivot is None else pivot
    source_rings = len(obj.data.vertices) // source_sides
    assert len(obj.data.vertices) == source_rings * source_sides
    ring_indices = sorted(set(round(i * (source_rings - 1) / (rings - 1)) for i in range(rings)))
    assert len(ring_indices) == rings
    side_indices = [round(i * source_sides / sides) for i in range(sides)]
    points = [[obj.matrix_world @ obj.data.vertices[ring * source_sides + side].co
               for side in side_indices] for ring in ring_indices]
    faces = tube_faces(rings, sides)
    if leaf:
        insertion = sum(points[0], Vector()) / sides
    rest, wilt = [], []
    for i, ring in enumerate(points):
        t = i / (rings - 1)
        if leaf:
            offset = sum(ring, Vector()) / sides - insertion
            offset.z = 0
            delta = -0.24 * t * offset - Vector((0, 0, .045 * t ** 1.65))
        else:
            delta = Vector()
        rest.extend(v - pivot for v in ring)
        wilt.extend(v - pivot + delta for v in ring)

    x0, x1, y0, y1 = tile(index, name)
    def uv(u, v):
        return ((x0 + (x1 - x0) * u) / SIZE, (y0 + (y1 - y0) * v) / SIZE)

    length = VESSEL_PROFILE if name.startswith("Clear cylindrical") else np.linspace(0, 1, rings)
    coords = []
    for section in range(rings - 1):
        bottom = .23 + .72 * length[section]
        top = .23 + .72 * length[section + 1]
        for side in range(sides):
            left, right = .045 + .91 * side / sides, .045 + .91 * (side + 1) / sides
            coords.append((uv(left, bottom), uv(right, bottom), uv(right, top), uv(left, top)))
    for end in range(2):
        center = .25 + .5 * end
        cap = [uv(center + .15 * math.cos(math.tau * j / sides),
                  .115 + .068 * math.sin(math.tau * j / sides)) for j in range(sides)]
        coords.extend((cap[0], cap[j], cap[j + 1]) for j in range(1, sides - 1))
    return Part(name, pivot, rest, wilt, faces, coords)


def face_panel(index):
    """Curve the cutout artwork around the glass and anchor its back inside the wall."""
    name = "Painted vessel face"
    x0, x1, y0, y1 = tile(index, name)
    def uv(u, v):
        return ((x0 + (x1 - x0) * u) / SIZE, (y0 + (y1 - y0) * v) / SIZE)

    rings = 17
    low, high = FACE_PROFILE
    profile = ((.0645, low), (.0645, high), (.0612, high), (.0612, low))
    vertices = []
    for theta in np.linspace(-math.pi / 2 - FACE_HALF_ANGLE, -math.pi / 2 + FACE_HALF_ANGLE, rings):
        vertices.extend(Vector((radius * math.cos(theta), radius * math.sin(theta), z)) for radius, z in profile)
    coords = []
    strips = ((.08, .91), (.017, .042), (.925, .948), (.961, .982))
    for ring in range(rings - 1):
        left, right = (.045 + .91 * point / (rings - 1) for point in (ring, ring + 1))
        for bottom, top in strips:
            coords.append((uv(left, bottom), uv(left, top), uv(right, top), uv(right, bottom)))
    for column in (.015, .980):
        cap = [uv(column + dx, .49 + dy) for dx, dy in ((0, 0), (.009, 0), (.009, .01), (0, .01))]
        coords.extend(((cap[0], cap[1], cap[2]), (cap[0], cap[2], cap[3])))
    return Part(name, Vector(), vertices, vertices, tube_faces(rings, 4), coords)


def make_mesh(name, parts, mat, parent, *, droop=False):
    rest, wilt, faces, uvs = [], [], [], {}
    for part in parts:
        vertex_start = len(rest)
        rest.extend(part.rest)
        wilt.extend(part.wilt)
        for face, uv in zip(part.faces, part.uv, strict=True):
            indices = tuple(v + vertex_start for v in face)
            faces.append(indices)
            uvs[frozenset(indices)] = dict(zip(indices, uv, strict=True))
    data = bpy.data.meshes.new(name)
    data.from_pydata(rest, [], faces)
    assert not data.validate(), name
    data.update()
    edit = bmesh.new()
    edit.from_mesh(data)
    bmesh.ops.recalc_face_normals(edit, faces=list(edit.faces))
    assert all(edge.is_manifold for edge in edit.edges), name
    assert all(face.calc_area() > 1e-12 for face in edit.faces), name
    assert edit.calc_volume(signed=True) > 0, name
    edit.to_mesh(data)
    edit.free()
    layer = data.uv_layers.new(name="Botanical PBR atlas")
    for face in data.polygons:
        mapping = uvs[frozenset(face.vertices)]
        for loop in face.loop_indices:
            layer.data[loop].uv = mapping[data.loops[loop].vertex_index]
        face.use_smooth = len(face.vertices) == 4
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    data.materials.append(mat)
    if droop:
        obj.shape_key_add(name="Basis")
        key = obj.shape_key_add(name="wilt_droop")
        key.data.foreach_set("co", np.array(wilt, dtype=np.float32).ravel())
        key.value = 0.0
    return obj


def paint_expression(u, z, color, alpha, front):
    """Draw opaque ink through the curved panel's alpha mask."""
    x = .0645 * np.sin((2 * u - 1) * FACE_HALF_ANGLE) / 1.84
    plum = (.026, .006, .018)
    pink = (.64, .082, .28)
    rose = (.85, .18, .43)
    ivory = (.94, .80, .64)

    def paint(distance, pigment):
        coverage = np.clip(.5 - distance / .00065, 0, 1) * front
        color[:] = color * (1 - coverage[:, :, None]) + np.array(pigment) * coverage[:, :, None]
        np.maximum(alpha, coverage, out=alpha)

    def ellipse(cx, cz, width, height, tilt=0):
        dx, dz = x - cx, z - cz
        rotated_x = math.cos(tilt) * dx + math.sin(tilt) * dz
        rotated_z = math.cos(tilt) * dz - math.sin(tilt) * dx
        return (np.hypot(rotated_x / width, rotated_z / height) - 1) * min(width, height)

    def stroke(points, radius, pigment):
        distance = np.full_like(x, np.inf)
        for (x0, z0), (x1, z1) in zip(points, points[1:]):
            dx, dz = x1 - x0, z1 - z0
            t = np.clip(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0, 1)
            distance = np.minimum(distance, np.hypot(x - x0 - t * dx, z - z0 - t * dz))
        paint(distance - radius, pigment)

    for center, height, tilt in ((-.011, .0908, .14), (.011, .0902, -.13)):
        outer = ellipse(center, height, .0104, .0075, tilt)
        inner = ellipse(center, height, .0085, .0055, tilt)
        lid = (height + .0008 + .12 * (x - center) - z)
        paint(outer, plum)
        paint(inner, ivory)
        paint(np.maximum(inner, lid), pink)
        pupil = ellipse(center + .002, height - .0006, .0028, .0041)
        paint(np.maximum.reduce((pupil, inner, -lid)), plum)
        stroke([(center - .0079, height + .0016), (center + .0080, height + .0007)], .00115, plum)
    stroke([(-.018, .1001), (-.013, .1021), (-.007, .1015)], .0011, pink)
    stroke([(.005, .1004), (.010, .1015), (.017, .0993)], .0011, pink)
    stroke([(-.011, .0797), (-.004, .0772), (.003, .0769), (.008, .0782), (.012, .0810)], .0016, plum)
    stroke([(.010, .0810), (.013, .0815), (.014, .0790)], .0011, plum)
    paint(ellipse(-.020, .0806, .0034, .00165, .18), rose)
    paint(ellipse(.020, .0801, .0034, .00150, -.10), rose)


def maps(parts):
    albedo = np.zeros((SIZE, SIZE, 4), np.float32)
    albedo[:, :, 3] = 1
    normal = np.empty_like(albedo)
    normal[:] = (.5, .5, 1, 1)
    orm = np.empty_like(albedo)
    orm[:] = (1, .52, 0, 1)
    for index, part in enumerate(parts):
        x0, x1, y0, y1 = tile(index, part.name)
        region = np.s_[y0:y1, x0:x1]
        x, y = np.meshgrid((np.arange(x1 - x0) + .5) / (x1 - x0),
                           (np.arange(y1 - y0) + .5) / (y1 - y0))
        u, v = (x - .045) / .91, np.clip((y - .23) / .72, 0, 1)
        phase = math.tau * u
        height = np.zeros_like(u)
        alpha = np.ones_like(u)
        rough = np.full_like(u, .44)
        noise = .008 * np.sin(27 * phase + 4 * v) * np.sin(16 * v + 1.8 * np.cos(phase))
        if part.name.startswith("Leaf"):
            edge = np.abs(np.cos(phase))
            midrib = np.exp(-(edge / .085) ** 2)
            taper = np.sin(math.pi * v) ** .6
            veins = np.exp(-(np.sin(12 * edge + .8 * v + .3 * np.sin(6 * v)) / .34) ** 2)
            tint = .04 * taper + .026 * (np.sin(phase) > 0) - .03 * edge + .014 * (index % 4) + noise
            color = np.array((.06, .19, .037)) + tint[:, :, None] * (.62, 1, .38)
            color += (midrib * .09 + veins * .025)[:, :, None] * (.86, 1, .55)
            height = midrib * .18 + veins * .038 + noise * .22
            rough = .41 - .07 * midrib + .04 * edge
        elif part.name.startswith("Cane"):
            ring_z = np.array([v.z for v in part.rest[::14]])
            z = np.interp(v, np.linspace(0, 1, len(ring_z)), ring_z)
            distance = np.min(np.abs(z[:, :, None] - np.array(NODES)), axis=2)
            scars = np.exp(-(distance / .00155) ** 2)
            grain = .026 * np.sin(8 * phase + .63 * np.sin(12 * v)) + .019 * np.sin(19 * phase + 1.1 * v) + noise
            color = np.array((.17, .29, .061)) + grain[:, :, None] + scars[:, :, None] * (.13, .105, .047)
            color[(y < .2) & (x > .5)] = (.22, .14, .060)
            height = grain * .6 + .063 * scars
        elif part.name.startswith("Axillary"):
            grain = .025 * np.sin(8 * phase + 3 * v) + noise
            color = np.array((.13, .27, .041)) + grain[:, :, None]
            height = grain * .51
        elif part.name.startswith("Root"):
            grain = .020 * np.sin(5 * phase - 5 * v) + noise
            color = np.array((.37, .16, .050)) + (.10 * v + grain + .022 * (index % 3))[:, :, None] * (1, .77, .42)
            height = grain
            rough[:] = .53
        elif part.name.startswith("Clear cylindrical"):
            # The closed vessel has both outer and inner walls. Give the eye
            # more opacity at the foot and lip while preserving the view of roots.
            profile = np.interp(v, VESSEL_PROFILE, np.arange(len(VESSEL_PROFILE)))
            rim = np.exp(-((profile - 6.1) / .80) ** 2)
            foot = np.maximum(np.clip(1 - profile / 3.8, 0, 1), np.clip((profile - 10) / 2, 0, 1))
            color = np.broadcast_to((.65, .79, .73), (*x.shape, 3)).copy()
            alpha = .090 + .55 * rim + .57 * foot
            rough[:] = .21
        elif part.name == "Painted vessel face":
            low, high = FACE_PROFILE
            z = low + ((y - .08) / .83) * (high - low)
            color = np.zeros((*x.shape, 3), dtype=np.float32)
            alpha = np.zeros_like(u)
            paint_expression(u, z, color, alpha, (x >= .045) & (x <= .955) & (y >= .08) & (y <= .91))
            rough[:] = .68
        else:
            rim = np.exp(-((v - .84) / .10) ** 2)
            color = np.broadcast_to((.32, .58, .53), (*x.shape, 3))
            alpha = .105 + .40 * rim
            rough[:] = .14
        albedo[region][:, :, :3] = np.clip(color, 0, 1)
        albedo[region][:, :, 3] = alpha
        dv, du = np.gradient(height)
        vec = np.stack((-du, -dv, np.ones_like(du)), axis=-1)
        normal[region][:, :, :3] = .5 + .5 * vec / np.linalg.norm(vec, axis=-1, keepdims=True)
        orm[region][:, :, 1] = rough
    return albedo, normal, orm


def alpha_image(pixels, folder):
    target = bpy.data.images.new("albedo", width=SIZE, height=SIZE, alpha=True)
    target.alpha_mode = "STRAIGHT"
    target.colorspace_settings.name = "sRGB"
    target.pixels.foreach_set(np.round(pixels * 255).astype(np.float32).ravel() / 255)
    target.filepath_raw = str(folder / "albedo.png")
    target.file_format = "PNG"
    target.save()
    target.pack()
    return target


def animation(pivot, index):
    for clip, frames, pitch, yaw in (
        ("Idle", 97, .042, .017),
        ("Notice", 37, .065, .056),
        ("Curious", 53, .090, .047),
        ("Concerned", 61, -.057, .037),
        ("Relieved", 49, .051, -.038),
        ("Celebrate", 47, .098, -.059),
    ):
        direction = (-1) ** index
        pose_track(pivot, clip, "rotation_euler", [
            (1, (0, 0, 0)), (round(frames * .28), (pitch * .37, direction * pitch, yaw)),
            (round(frames * .62), (-pitch * .27, -.62 * direction * pitch, -.45 * yaw)),
            (frames, (0, 0, 0)),
        ])


def extract():
    scene = bpy.context.scene
    bpy.context.view_layer.update()
    cane = bpy.data.objects["Cane · seven nodes"]
    stem_group = bpy.data.collections["01 Canes and shoots"]
    roots = sorted(bpy.data.collections["03 Water roots"].objects, key=lambda obj: obj.name)
    all_leaves = bpy.data.collections["02 Leaf blades"].objects
    all_shoots = sorted((obj for obj in stem_group.objects if obj != cane), key=lambda obj: obj.name)
    parts, parents, moving = [], {}, []

    def add(obj, source_sides, sides, rings, pivot=None, leaf=False):
        part = reduced_part(obj, len(parts), source_sides, sides, rings, pivot, leaf)
        parts.append(part)
        if "attachment_parent" in obj:
            parents[part.name] = obj["attachment_parent"]
        return part

    add(cane, 28, 14, 47)
    for index, shoot in enumerate(all_shoots):
        pivot = cane_point(shoot["node_z_m"], math.radians((174, -8)[index]), .0048)
        group = [add(shoot, 12, 8, 13, pivot)]
        group.extend(add(leaf, 10, 8, 13, pivot, True)
                     for leaf in sorted(all_leaves, key=lambda obj: obj.name) if leaf.parent == shoot)
        moving.append(group)
    static = [parts[0]]
    assert [len(group) for group in moving] == [8, 8] and len(roots) == 30
    for root in roots:
        args = (8, 6, 11) if root.parent == cane else (6, 5, 6)
        static.append(add(root, *args))
    vessel = add(bpy.data.objects["Clear cylindrical study vessel"], 80, 40, 13)
    water = add(bpy.data.objects["Waterline and meniscus"], 80, 40, 4)
    panel = face_panel(len(parts))
    parts.append(panel)
    static.append(panel)
    assert scene["waterline_m"] == WATERLINE
    return parts, parents, static, moving, vessel, water


def verify_attachments(parts, parents, moving):
    angle_extremes = [(0, 0, 0), (.037, .099, -.060), (-.037, -.099, .060)]
    names = {part.name for group in moving for part in group}
    root_max = max(vertex.z for part in parts if part.name.startswith("Root") for vertex in part.rest)
    assert root_max < WATERLINE
    count = 0
    for angle in angle_extremes:
        for droop in (0, .5, 1):
            trees = {}
            for part in parts:
                rot = Euler(angle if part.name in names else (0, 0, 0)).to_matrix()
                vertices = [rot @ base.lerp(wilt, droop) + part.pivot
                            for base, wilt in zip(part.rest, part.wilt, strict=True)]
                trees[part.name] = BVHTree.FromPolygons(vertices, part.faces)
                if part.name in names:
                    assert min(vertex.z for vertex in vertices) > WATERLINE, part.name
            for child, support in parents.items():
                assert trees[child].overlap(trees[support]), (child, support, angle, droop)
                count += 1
    return count


def render(scene, package, objects, camera):
    scene.cycles.samples = 20
    scene.cycles.transparent_max_bounces = 12
    target = Vector((.003, 0, .185))
    def camera_at(position, focus=target, scale=.48):
        camera.location = position
        camera.rotation_euler = (focus - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale

    cameras = {
        "front": ((0, -.92, .302), target, .47),
        "iso_45": ((.64, -.64, .424), target, .47),
        "rear": ((0, .91, .355), target, .47),
        "top": ((0, 0, .92), target, .31),
        "roots": ((.053, -.85, .15), Vector((0, 0, .072)), .193),
        "wilt": ((.64, -.64, .424), target, .47),
    }
    camera_at(*cameras["iso_45"])
    scene.render.filepath = "//../review/lucky-bamboo-iso_45.png"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(package / "source" / "lucky-bamboo-runtime.blend"))
    for name, args in cameras.items():
        camera_at(*args)
        for canopy in objects:
            canopy.data.shape_keys.key_blocks["wilt_droop"].value = float(name == "wilt")
        scene.render.filepath = str(package / "review" / f"lucky-bamboo-{name}.png")
        bpy.ops.render.render(write_still=True)
    for canopy in objects:
        canopy.data.shape_keys.key_blocks["wilt_droop"].value = 0
    camera_at(*cameras["front"])
    bpy.data.objects["Plane"].hide_render = True
    scene.render.film_transparent = True
    scene.render.resolution_percentage = 63
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 86
    scene.render.filepath = str(package / "runtime" / "lucky-bamboo-pilot-preview.webp")
    bpy.ops.render.render(write_still=True)


def build(package):
    parts, parents, static, moving, vessel, water = extract()
    joins = verify_attachments(parts, parents, moving)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.render.fps = 24
    scene.render.threads_mode, scene.render.threads = "FIXED", 4
    source, runtime, textures = (package / name for name in ("source", "runtime", "textures"))
    for folder in (source, runtime, textures, package / "review"):
        folder.mkdir(parents=True, exist_ok=True)
    mat = material("Lucky Bamboo botanical PBR atlas", "ffffff", .51)
    glass = material("Clear glass and water PBR atlas", "ffffff", .21)
    root = empty("lucky_bamboo_pilot")
    fixed = make_mesh("Segmented cane and submerged roots", static, mat, root)
    container = make_mesh("Visible glass vessel", [vessel], glass, root)
    water_obj = make_mesh("Water surface and meniscus", [water], glass, root)
    pivots, canopies = [], []
    for index, group in enumerate(moving, 1):
        pivot = empty(f"Axillary node {index}", root)
        pivot.location = group[0].pivot
        canopies.append(make_mesh(f"Leafy shoot {index}", group, mat, pivot, droop=True))
        animation(pivot, index)
        pivots.append(pivot)
    albedo, normal, orm = maps(parts)
    ao = bake_ao(scene, mat, (fixed, *canopies))
    orm[:, :, 0] = np.where(ao > .01, np.clip(.34 + .66 * ao, 0, 1), 1)
    albedo = alpha_image(albedo, textures)
    normal = image("normal", normal, textures, data=True)
    orm = image("orm", orm, textures, data=True)
    for surface in (mat, glass):
        link_pbr(surface, albedo, normal, orm)
    nodes = mat.node_tree.nodes
    base = next(node for node in nodes if node.label == "Base Color")
    shader = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
    cutout = nodes.new("ShaderNodeMath")
    cutout.operation = "ROUND"
    mat.node_tree.links.new(base.outputs["Alpha"], cutout.inputs[0])
    mat.node_tree.links.new(cutout.outputs[0], shader.inputs["Alpha"])
    nodes = glass.node_tree.nodes
    base = next(node for node in nodes if node.label == "Base Color")
    shader = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
    glass.node_tree.links.new(base.outputs["Alpha"], shader.inputs["Alpha"])
    glass.use_backface_culling = True
    bpy.ops.object.select_all(action="DESELECT")
    for obj in (root, fixed, container, water_obj, *canopies, *pivots):
        obj.select_set(True)
    for pivot in pivots:
        for track in pivot.animation_data.nla_tracks:
            track.mute = False
    bpy.context.view_layer.objects.active = root
    glb = runtime / "lucky-bamboo-pilot.glb"
    status = bpy.ops.export_scene.gltf(
        filepath=str(glb), export_format="GLB", use_selection=True, export_texcoords=True,
        export_normals=True, export_materials="EXPORT", export_morph=True,
        export_animations=True, export_animation_mode="NLA_TRACKS", export_frame_range=False,
        export_morph_animation=False, export_vertex_color="NONE", export_image_format="WEBP",
        export_image_quality=92,
    )
    assert status == {"FINISHED"}
    for pivot in pivots:
        for track in pivot.animation_data.nla_tracks:
            track.mute = True
        pivot.rotation_euler = (0, 0, 0)
    scene.frame_set(1)
    metrics = validate(glb, morph="wilt_droop")
    document, _ = read_glb(glb)
    assert {clip["name"] for clip in document["animations"]} == set(CLIPS)
    assert all(len(clip["channels"]) == 2 for clip in document["animations"])
    assert sorted(mat.get("alphaMode", "OPAQUE") for mat in document["materials"]) == ["BLEND", "MASK"]
    assert len(document["images"]) == 3, document["images"]
    root["waterline_m"] = WATERLINE
    root["scientific_name"] = "Dracaena sanderiana"
    root["attachment_intersections_verified"] = joins
    camera = lighting(scene)
    render(scene, package, canopies, camera)
    print("LUCKY_BAMBOO_RUNTIME " + json.dumps({**metrics, "attachmentsAcrossPoses": joins,
          "blender": bpy.app.version_string, "caneHeightMeters": CANE_TOP,
          "clips": CLIPS}), flush=True)


def verify_runtime(glb):
    source_root = bpy.data.objects["lucky_bamboo_pilot"]
    assert abs(source_root["waterline_m"] - WATERLINE) < 1e-7
    assert source_root["attachment_intersections_verified"] == 414
    assert {(im.size[0], im.size[1]) for im in bpy.data.images if im.packed_file} == {(SIZE, SIZE)}
    assert len([im for im in bpy.data.images if im.packed_file]) == 3
    validate(glb, morph="wilt_droop")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(glb)) == {"FINISHED"}
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    assert len(meshes) == 5
    bpy.context.view_layer.update()
    heights = []
    triangles = 0
    morph_count = 0
    for obj in meshes:
        obj.data.calc_loop_triangles()
        triangles += len(obj.data.loop_triangles)
        assert len(obj.data.uv_layers) == 1, obj.name
        heights.extend((obj.matrix_world @ v.co).z for v in obj.data.vertices)
        if obj.data.shape_keys:
            morph = obj.data.shape_keys.key_blocks["wilt_droop"]
            assert morph.value == 0
            morph_count += 1
    assert triangles == 8460 and morph_count == 2
    assert abs(min(heights)) <= .005 and .37 < max(heights) < .39
    assert len(bpy.data.actions) >= len(CLIPS)
    print("LUCKY_BAMBOO_ROUND_TRIP " + json.dumps({
        "triangles": triangles, "morphedMeshes": morph_count,
        "groundMeters": min(heights), "heightMeters": max(heights), "importedActions": len(bpy.data.actions),
    }), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    operation = parser.add_mutually_exclusive_group(required=True)
    operation.add_argument("--package", type=Path)
    operation.add_argument("--verify-runtime", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if args.verify_runtime is not None:
        verify_runtime(args.verify_runtime.resolve())
    else:
        build(args.package.resolve())
