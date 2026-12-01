"""Build or verify the editable Lucky Bamboo cane anatomy study in Blender 5.2."""
import argparse
import json
import math
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


WATERLINE = 0.073
CANE_BASE = 0.018
CANE_TOP = 0.277
NODES = (0.033, 0.061, 0.100, 0.139, 0.178, 0.215, 0.252)
TAU = math.tau


def collection(name):
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    return group


def pbr(name, color, roughness):
    material = bpy.data.materials.new(name)
    material.diffuse_color = (*color, 1)
    shader = next(node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    return material, shader


def clear_material(name, tint, ior, opacity, roughness):
    material, shader = pbr(name, tint, roughness)
    tree = material.node_tree
    output = next(node for node in tree.nodes if node.type == "OUTPUT_MATERIAL")
    shader.inputs["IOR"].default_value = ior
    shader.inputs["Transmission Weight"].default_value = 1
    transparent = tree.nodes.new("ShaderNodeBsdfTransparent")
    mix = tree.nodes.new("ShaderNodeMixShader")
    mix.inputs[0].default_value = opacity
    tree.links.new(transparent.outputs[0], mix.inputs[1])
    tree.links.new(shader.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], output.inputs["Surface"])
    return material


def mesh_object(name, group, vertices, faces, materials, face_materials=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for material in materials:
        mesh.materials.append(material)
    for face in mesh.polygons:
        face.use_smooth = len(face.vertices) == 4
        if face_materials is not None:
            face.material_index = face_materials[face.index]
    edit = bmesh.new()
    edit.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(edit, faces=list(edit.faces))
    edit.to_mesh(mesh)
    edit.free()
    obj = bpy.data.objects.new(name, mesh)
    group.objects.link(obj)
    return obj


def tube_faces(rings, sides):
    faces = [
        (ring * sides + side, ring * sides + (side + 1) % sides,
         (ring + 1) * sides + (side + 1) % sides, (ring + 1) * sides + side)
        for ring in range(rings - 1)
        for side in range(sides)
    ]
    # Fan caps avoid both n-gons and an extra center vertex at narrow tips.
    for offset in (0, (rings - 1) * sides):
        faces.extend((offset, offset + side, offset + side + 1) for side in range(1, sides - 1))
    return faces


def curve(points, steps):
    a, b, c, d = map(Vector, points)
    return [
        (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d
        for t in (n / steps for n in range(steps + 1))
    ]


def swept(name, group, path, widths, depths, sides, material, reference, fold=0.0):
    vertices = []
    reference = Vector(reference)
    for index, (center, width, depth) in enumerate(zip(path, widths, depths)):
        tangent = (path[min(index + 1, len(path) - 1)] - path[max(index - 1, 0)]).normalized()
        across = tangent.cross(reference).normalized()
        up = across.cross(tangent).normalized()
        for side in range(sides):
            angle = TAU * side / sides
            lateral = math.cos(angle)
            vertices.append(center + width * lateral * across +
                            (depth * math.sin(angle) - fold * width * lateral ** 2) * up)
    return mesh_object(name, group, vertices, tube_faces(len(path), sides), [material])


def radial(name, group, profile, sides, materials, center, face_index=None):
    vertices = [
        (*(
            a + radius * math.cos(angle) if i == 0 else a + radius * math.sin(angle)
            for i, a in enumerate(center(z))
        ), z)
        for z, radius in profile
        for angle in (TAU * side / sides for side in range(sides))
    ]
    faces = tube_faces(len(profile), sides)
    face_materials = None
    if face_index is not None:
        z_by_face = [sum(vertices[v][2] for v in face) / len(face) for face in faces]
        face_materials = [face_index(z) for z in z_by_face]
    return mesh_object(name, group, vertices, faces, materials, face_materials)


def cane_center(z):
    relative = (z - CANE_BASE) / (CANE_TOP - CANE_BASE)
    return (-0.009 + relative * 0.014 + 0.004 * math.sin(relative * math.pi), 0.002 * relative)


def cane_point(z, angle, radius):
    x, y = cane_center(z)
    return Vector((x + radius * math.cos(angle), y + radius * math.sin(angle), z))


def bind_attachment(child, support):
    child.parent = support
    child["attachment_parent"] = support.name


def build_cane(group, body, node, scar):
    levels = {CANE_BASE, CANE_BASE + 0.001, CANE_TOP - 0.003, CANE_TOP - 0.001, CANE_TOP}
    levels.update(z - offset for z in NODES for offset in (0.0022, 0.0011, 0.0004, -0.0004, -0.0012, -0.0024))
    profile = []
    for z in sorted(levels):
        distance = min(abs(z - node_z) for node_z in NODES)
        swelling = 0.0016 * max(0, 1 - distance / 0.0024)
        taper = 0.0078 - 0.0019 * (z - CANE_BASE) / (CANE_TOP - CANE_BASE)
        cap_bevel = 0.00065 if z in (CANE_BASE, CANE_TOP) else 0
        profile.append((z, taper + swelling - cap_bevel))

    def faced(z):
        if z > CANE_TOP - 0.0005 or z < CANE_BASE + 0.0005:
            return 2
        return int(min(abs(z - node_z) for node_z in NODES) <= 0.00065)

    cane = radial("Cane · seven nodes", group, profile, 28, [body, node, scar], cane_center, faced)
    cane["node_heights_m"] = NODES
    return cane


def build_roots(group, cane, materials):
    for node_index, z in enumerate(NODES[:2], 1):
        for root_index in range(5):
            theta = -1.39 + root_index * 1.17 + (node_index - 1) * 0.48
            radial_dir = Vector((math.cos(theta), math.sin(theta), 0))
            kind = Vector((-math.sin(theta), math.cos(theta), 0))
            origin = cane_point(z, theta, 0.0068)
            spread = 0.018 + 0.0018 * root_index + 0.002 * (node_index - 1)
            fall = z - (0.012 + 0.0025 * (root_index % 3))
            toward_tip = origin + radial_dir * spread + kind * (0.007 * (-1) ** root_index)
            toward_tip.z -= fall
            path = curve((origin, origin + radial_dir * 0.018 + Vector((0, 0, 0.003)),
                          toward_tip - Vector((0, 0, 0.002)), toward_tip), 18)
            radius = 0.00120 + 0.00013 * (root_index % 3)
            taper = [0.00012 + radius * (1 - n / 18) ** 0.8 for n in range(19)]
            root = swept(f"Root N{node_index}.{root_index + 1:02d}", group, path, taper, taper,
                         8, materials[root_index % len(materials)], kind)
            root["node_z_m"] = z
            bind_attachment(root, cane)
            for branch_index, along in enumerate((7, 11), 1):
                start = path[along]
                sideways = kind * (-1) ** (branch_index + root_index)
                end = start + sideways * (0.007 + 0.002 * (root_index % 3)) + radial_dir * 0.003
                end.z = max(0.010 + 0.001 * root_index, start.z - 0.016)
                branch = curve((start, start + sideways * 0.004, end + Vector((0, 0, 0.005)), end), 9)
                taper = [0.00010 + 0.00043 * (1 - n / 9) for n in range(10)]
                rootlet = swept(f"Rootlet N{node_index}.{root_index + 1:02d}.{branch_index}",
                                group, branch, taper, taper, 6, materials[(root_index + 1) % len(materials)],
                                radial_dir)
                bind_attachment(rootlet, root)


def build_shoots(group, blades, cane, stem_material, leaf_materials):
    # Length, radial offset and spread differ across the two crowns so their
    # silhouette remains legible in the study camera.
    shoots = (
        (NODES[3], math.radians(174), 0.109, 0.042, 0.091),
        (NODES[5], math.radians(-8), 0.119, 0.031, 0.100),
    )
    for shoot_index, (z, azimuth, rise, spread, length) in enumerate(shoots, 1):
        outward = Vector((math.cos(azimuth), math.sin(azimuth), 0))
        lateral = Vector((-math.sin(azimuth), math.cos(azimuth), 0))
        start = cane_point(z, azimuth, 0.0048)
        upright = Vector((0, 0, 1))
        path = curve((start, start + 0.018 * outward + 0.009 * upright,
                      start + 0.74 * spread * outward + 0.62 * rise * upright,
                      start + spread * outward + rise * upright), 24)
        taper = [0.0012 + 0.0026 * (1 - n / 24) for n in range(25)]
        shoot = swept(f"Axillary shoot {shoot_index}", group, path, taper, taper, 12, stem_material, lateral)
        shoot["node_z_m"] = z
        bind_attachment(shoot, cane)
        leaf_specs = (
            (7, -61, 0.74, -0.012),
            (10, 54, 0.95, -0.008),
            (13, -17, 1.02, 0.010),
            (16, 91, 0.82, 0.014),
            (19, -83, 0.79, 0.024),
            (21, 28, 0.64, 0.041),
            (23, -9, 0.39, 0.052),
        )
        for index, (point, offset, proportion, growth) in enumerate(leaf_specs, 1):
            angle = azimuth + math.radians(offset + (shoot_index - 1) * 10)
            direction = Vector((math.cos(angle), math.sin(angle), 0))
            origin = path[point]
            leaf_length = length * proportion
            shape = curve((origin, origin + 0.16 * leaf_length * direction + (0.034 + growth * 0.22) * upright,
                           origin + 0.63 * leaf_length * direction + (0.026 + growth) * upright,
                           origin + leaf_length * direction + growth * upright), 24)
            width = [
                0.00016 + (0.0123 * proportion) * math.sin(math.pi * (n / 24) ** 0.78) ** 1.1
                + 0.00065 * (1 - n / 24) ** 7 for n in range(25)
            ]
            depth = [0.000085 + 0.00028 * (1 - n / 24) for n in range(25)]
            leaf = swept(f"Leaf S{shoot_index}.{index:02d}", blades, shape, width, depth, 10,
                         leaf_materials[(index + shoot_index) % len(leaf_materials)], upright, fold=0.17)
            bind_attachment(leaf, shoot)


def aim(obj, focus):
    obj.rotation_euler = (Vector(focus) - obj.location).to_track_quat("-Z", "Y").to_euler()


def area(group, name, location, power, size, color):
    source = bpy.data.lights.new(name, "AREA")
    source.energy = power
    source.size = size
    source.color = color
    light = bpy.data.objects.new(name, source)
    group.objects.link(light)
    light.location = location
    aim(light, (0, 0, 0.17))


def build(package):
    scene = bpy.context.scene
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for group in list(bpy.data.collections):
        bpy.data.collections.remove(group)
    for blocks in (bpy.data.meshes, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        for block in list(blocks):
            if block.users == 0:
                blocks.remove(block)

    stem_group = collection("01 Canes and shoots")
    leaf_group = collection("02 Leaf blades")
    root_group = collection("03 Water roots")
    set_group = collection("04 Vessel and water")
    studio = collection("05 Studio")

    body, shader = pbr("Cane · mottled green", (0.23, 0.36, 0.060), 0.34)
    tree = body.node_tree
    tex_coord = tree.nodes.new("ShaderNodeTexCoord")
    stretch = tree.nodes.new("ShaderNodeVectorMath")
    stretch.operation = "MULTIPLY"
    stretch.inputs[1].default_value = (2, 2, 0.25)
    grains = tree.nodes.new("ShaderNodeTexNoise")
    grains.inputs["Scale"].default_value = 10
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.065, 0.158, 0.022, 1)
    ramp.color_ramp.elements[1].color = (0.35, 0.46, 0.084, 1)
    tree.links.new(tex_coord.outputs["Generated"], stretch.inputs[0])
    tree.links.new(stretch.outputs[0], grains.inputs["Vector"])
    tree.links.new(grains.outputs["Fac"], ramp.inputs["Fac"])
    tree.links.new(ramp.outputs[0], shader.inputs["Base Color"])
    node = pbr("Cane · pale leaf scar", (0.42, 0.47, 0.171), 0.42)[0]
    scar = pbr("Cane · sealed apical cut", (0.24, 0.157, 0.069), 0.47)[0]
    stem = pbr("Shoot · fresh green", (0.19, 0.36, 0.035), 0.39)[0]
    roots = [pbr(f"Root · amber {index + 1}", color, 0.42)[0]
             for index, color in enumerate(((0.53, 0.205, 0.058), (0.34, 0.108, 0.032), (0.66, 0.288, 0.091)))]
    leaves = []
    for index, color in enumerate(((0.061, 0.242, 0.036), (0.095, 0.31, 0.038), (0.14, 0.345, 0.051))):
        material, bsdf = pbr(f"Blade · chlorophyll {index + 1}", color, 0.39)
        bsdf.inputs["Subsurface Weight"].default_value = 0.045
        bsdf.inputs["Subsurface Radius"].default_value = (0.0015, 0.003, 0.0008)
        leaves.append(material)

    cane = build_cane(stem_group, body, node, scar)
    build_roots(root_group, cane, roots)
    build_shoots(stem_group, leaf_group, cane, stem, leaves)

    glass = clear_material("Vessel · clear glass", (0.91, 0.98, 0.98), 1.46, 0.10, 0.046)
    rim = clear_material("Vessel · polished edge", (0.84, 0.95, 0.95), 1.46, 0.78, 0.070)
    water = clear_material("Water · clear", (0.88, 0.97, 0.96), 1.333, 0.08, 0.035)
    meniscus = pbr("Water · meniscus", (0.21, 0.46, 0.40), 0.29)[0]
    vessel_profile = [(0.000, 0.059), (0.0019, 0.061), (0.0045, 0.0625), (0.009, 0.063),
                      (0.100, 0.063), (0.103, 0.0627), (0.1045, 0.0620), (0.1045, 0.0608),
                      (0.1030, 0.0601), (0.100, 0.0595), (0.009, 0.0595), (0.007, 0.058), (0.006, 0.056)]
    radial("Clear cylindrical study vessel", set_group, vessel_profile, 80, [glass, rim],
           lambda _: (0, 0), lambda z: int(z > 0.101 or z < 0.0045))
    water_obj = radial("Waterline and meniscus", set_group,
                       [(0.008, 0.0587), (WATERLINE - 0.0015, 0.0587),
                        (WATERLINE, 0.0585), (WATERLINE - 0.0006, 0.0566)],
                       80, [water, meniscus], lambda _: (0, 0),
                       lambda z: int(WATERLINE - 0.00079 < z < WATERLINE - 0.00001 and
                                     abs(z - (WATERLINE - 0.0006)) > 0.00001))
    water_obj["waterline_z_m"] = WATERLINE

    floor = pbr("Seamless background · sage linen", (0.29, 0.36, 0.28), 0.83)[0]
    mesh_object("Seamless background", studio, [(-12, -12, -0.0004), (12, -12, -0.0004),
                (12, 12, -0.0004), (-12, 12, -0.0004)], [(0, 1, 2, 3)], [floor])
    camera_data = bpy.data.cameras.new("Anatomy camera")
    camera = bpy.data.objects.new("Anatomy camera", camera_data)
    studio.objects.link(camera)
    camera.location = (0.19, -0.95, 0.378)
    aim(camera, (0.005, 0, 0.194))
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 0.455
    scene.camera = camera
    area(studio, "Key · diffuse window", (-0.29, -0.17, 0.54), 11, 0.31, (1, 0.91, 0.78))
    area(studio, "Fill · softbox", (0.34, -0.20, 0.34), 3, 0.32, (0.76, 0.88, 1))
    area(studio, "Rim · overhead", (0.08, 0.26, 0.47), 9, 0.24, (1, 0.97, 0.83))
    scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.63, 0.67, 0.62, 1)
    scene.world.node_tree.nodes.get("Background").inputs[1].default_value = 0.24
    scene.view_settings.exposure = -0.45
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.length_unit = "CENTIMETERS"
    scene["scientific_name"] = "Dracaena sanderiana"
    scene["study_scope"] = "Synthetic one-cane water-grown specimen for editable anatomy review"
    scene["botanical_reference"] = "https://plants.ces.ncsu.edu/plants/dracaena-sanderiana/"
    scene["node_reference"] = "https://extension.illinois.edu/houseplants/cuttings"
    scene["waterline_m"] = WATERLINE
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.transparent_max_bounces = 12
    scene.render.resolution_x = 768
    scene.render.resolution_y = 768
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    bpy.context.view_layer.update()
    for screen in bpy.data.screens:
        for editor in screen.areas:
            if editor.type == "VIEW_3D":
                editor.spaces.active.region_3d.view_perspective = "CAMERA"
                editor.spaces.active.overlay.show_overlays = False

    blend_path = package / "source" / "lucky-bamboo-pilot.blend"
    image_path = package / "review" / "lucky-bamboo-anatomy.png"
    blend_path.parent.mkdir(parents=True, exist_ok=True)
    image_path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = "//../review/lucky-bamboo-anatomy.png"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    bpy.ops.render.render(write_still=True)


def verify():
    scene = bpy.context.scene
    cane = bpy.data.objects["Cane · seven nodes"]
    roots = list(bpy.data.collections["03 Water roots"].objects)
    leaves = list(bpy.data.collections["02 Leaf blades"].objects)
    shoots = [obj for obj in bpy.data.collections["01 Canes and shoots"].objects if obj != cane]
    specimen = [cane, *shoots, *leaves, *roots]
    vessel = bpy.data.objects["Clear cylindrical study vessel"]
    water = bpy.data.objects["Waterline and meniscus"]
    waterline = water["waterline_z_m"]

    def bounds(objects):
        vertices = [obj.matrix_world @ vertex.co for obj in objects for vertex in obj.data.vertices]
        return [[min(v[axis] for v in vertices), max(v[axis] for v in vertices)] for axis in range(3)]

    def tree(obj):
        return BVHTree.FromPolygons([obj.matrix_world @ vertex.co for vertex in obj.data.vertices],
                                   [tuple(face.vertices) for face in obj.data.polygons])

    trees = {obj.name: tree(obj) for obj in specimen}
    for obj in specimen:
        if obj == cane:
            continue
        assert obj.parent.name == obj["attachment_parent"], obj.name
        assert trees[obj.name].overlap(trees[obj.parent.name]), obj.name
    primary_roots = [obj for obj in roots if obj.parent == cane]
    submerged_nodes = sorted({obj["node_z_m"] for obj in primary_roots})
    assert len(submerged_nodes) == 2 and all(z < waterline for z in submerged_nodes)
    assert bounds(roots)[2][1] < waterline < bounds([*shoots, *leaves])[2][0]
    assert abs(bounds([water])[2][1] - waterline) < 0.000001
    assert len(cane["node_heights_m"]) == 7 and len(shoots) == 2 and len(leaves) == 14
    assert len(primary_roots) == 10 and len(roots) == 30
    for obj in [*specimen, vessel, water]:
        mesh = bmesh.new()
        mesh.from_mesh(obj.data)
        assert all(edge.is_manifold for edge in mesh.edges), obj.name
        assert all(face.calc_area() > 1e-10 for face in mesh.faces), obj.name
        assert mesh.calc_volume(signed=True) > 0, obj.name
        mesh.free()

    def triangles(objects):
        for obj in objects:
            obj.data.calc_loop_triangles()
        return sum(len(obj.data.loop_triangles) for obj in objects)

    specimen_bounds = bounds(specimen)
    evidence = {
        "blender": bpy.app.version_string,
        "source": bpy.data.filepath,
        "scene_meshes": sum(obj.type == "MESH" for obj in scene.objects),
        "specimen_meshes": len(specimen),
        "specimen_triangles": triangles(specimen),
        "scene_triangles": triangles([obj for obj in scene.objects if obj.type == "MESH"]),
        "scene_materials": len({material for obj in scene.objects if obj.type == "MESH"
                                for material in obj.data.materials}),
        "dimensions_m": [round(hi - lo, 6) for lo, hi in specimen_bounds],
        "specimen_min_z_m": round(specimen_bounds[2][0], 6),
        "vessel_min_z_m": round(bounds([vessel])[2][0], 6),
        "nodes_m": list(cane["node_heights_m"]),
        "submerged_nodes_m": submerged_nodes,
        "waterline_m": waterline,
        "root_top_m": round(bounds(roots)[2][1], 6),
        "foliage_min_z_m": round(bounds([*shoots, *leaves])[2][0], 6),
        "intersecting_parent_joins": len(specimen) - 1,
        "primary_roots": len(primary_roots),
        "rootlets": len(roots) - len(primary_roots),
        "shoots": len(shoots),
        "blades": len(leaves),
    }
    print("LUCKY_BAMBOO_QA " + json.dumps(evidence))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--package", type=Path)
    parser.add_argument("--verify", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.verify:
        verify()
    elif args.package is not None:
        build(args.package.resolve())
    else:
        parser.error("pass --package or --verify")
