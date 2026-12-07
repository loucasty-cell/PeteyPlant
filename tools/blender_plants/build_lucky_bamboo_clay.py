"""Build a soil-grown Lucky Bamboo variant from the verified animated pilot."""

import argparse
import json
import math
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_fittonia import CLIPS, SIZE, image
from build_lucky_bamboo import tube_faces
from build_lucky_bamboo_runtime import Part, alpha_image, make_mesh, reduced_part
from validate_glb import read_glb, validate


ASSET = "lucky-bamboo-clay"
POT = (SIZE // 8, 6 * SIZE // 8, round(6 * SIZE / 7), SIZE)
SOIL = (6 * SIZE // 8, SIZE, round(6 * SIZE / 7), SIZE)
POT_HEIGHT = .120


def atlas_uv(bounds, u, v):
    x0, x1, y0, y1 = bounds
    return ((x0 + 4 + (x1 - x0 - 8) * u) / SIZE,
            (y0 + 4 + (y1 - y0 - 8) * v) / SIZE)


def lathe(name, profile, bounds, *, radial=False):
    """Close both ends and map caps in polar coordinates."""
    sides = 64
    points = [
        Vector((radius * math.cos(angle), radius * math.sin(angle), z))
        for radius, z in profile
        for angle in np.linspace(math.pi / 2, math.pi / 2 + math.tau, sides, endpoint=False)
    ]
    faces = tube_faces(len(profile), sides)
    uv = []
    for index, face in enumerate(faces):
        if radial or index >= (len(profile) - 1) * sides:
            radius = profile[0][0] if radial else profile[5][0]
            uv.append(tuple(atlas_uv(bounds, .5 + .46 * points[v].x / radius,
                                           .5 + .46 * points[v].y / radius) for v in face))
            continue
        ring, side = divmod(index, sides)
        start, end = side / sides, (side + 1) / sides
        bottom, top = profile[ring][1] / POT_HEIGHT, profile[ring + 1][1] / POT_HEIGHT
        uv.append(tuple(atlas_uv(bounds, u, v) for u, v in
                        ((start, bottom), (end, bottom), (end, top), (start, top))))
    return Part(name, Vector(), points, points, faces, uv)


def paint_pottery(x, y):
    glaze = np.empty((*x.shape, 4), np.float32)
    glaze[:] = (.30, .68, .60, 1)
    glaze[:, :, :3] += (.038 * (1 - y) + .012 * np.sin(91 * x) * np.sin(76 * y))[:, :, None]
    glaze[y < .23, :3] = (.89, .49, .33)
    glaze[(y >= .23) & (y < .275), :3] = (.97, .77, .45)
    glaze[y > .88, :3] = (.98, .84, .61)

    # The camera faces -Y. UV half-turn is the middle of the expression.
    def ellipse(cx, cy, rx, ry):
        return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1

    ink = (.095, .070, .115)
    for direction in (-1, 1):
        eye = .5 + direction * .051
        glaze[ellipse(eye, .617, .027, .126), :3] = ink
        glaze[ellipse(eye - .006, .657, .009, .043), :3] = (1, .97, .88)
        glaze[ellipse(eye + .008, .579, .004, .020), :3] = (.70, .90, .83)
        glaze[ellipse(.5 + direction * .091, .461, .023, .055), :3] = (.98, .48, .39)
        glaze[ellipse(eye + direction * .001, .784, .021, .023), :3] = (.15, .30, .27)
    smile = ellipse(.5, .467, .033, .116) & (y < .505)
    glaze[smile, :3] = ink
    glaze[smile & ellipse(.503, .392, .021, .048), :3] = (.94, .40, .46)
    return glaze


def paint_soil(x, y):
    rgb = np.empty((*x.shape, 4), np.float32)
    grains = np.sin(118 * x + 7 * np.sin(47 * y)) * np.sin(121 * y + 8 * np.sin(31 * x))
    patches = np.sin(31 * x + 3 * np.sin(22 * y)) * np.sin(24 * y)
    rgb[:] = (.28, .155, .101, 1)
    rgb[:, :, :3] += (.065 * grains + .083 * patches)[:, :, None] * (1, .72, .45)
    for px, py, a, b in ((.25, .30, .024, .014), (.70, .24, .032, .018),
                          (.43, .75, .031, .018), (.66, .57, .013, .020),
                          (.20, .66, .014, .019), (.55, .28, .012, .014)):
        rgb[((x - px) / a) ** 2 + ((y - py) / b) ** 2 < 1, :3] = (.81, .69, .52)
    return rgb


def repack(material):
    nodes = {node.label: node for node in material.node_tree.nodes if node.type == "TEX_IMAGE"}
    arrays = {}
    for label in ("Base Color", "Normal", "ORM"):
        pixels = np.empty(SIZE * SIZE * 4, np.float32)
        nodes[label].image.pixels.foreach_get(pixels)
        arrays[label] = pixels.reshape(SIZE, SIZE, 4)
    for bounds, paint, roughness in ((POT, paint_pottery, .42), (SOIL, paint_soil, .90)):
        x0, x1, y0, y1 = bounds
        tile_pixels = np.s_[y0:y1, x0:x1]
        x, y = np.meshgrid((np.arange(x1 - x0) - 3.5) / (x1 - x0 - 8),
                           (np.arange(y1 - y0) - 3.5) / (y1 - y0 - 8))
        arrays["Base Color"][tile_pixels] = paint(x, y)
        arrays["Normal"][tile_pixels] = (.5, .5, 1, 1)
        arrays["ORM"][tile_pixels] = (1, roughness, 0, 1)
    with TemporaryDirectory(prefix=ASSET) as work:
        folder = Path(work)
        nodes["Base Color"].image = alpha_image(arrays["Base Color"], folder)
        nodes["Normal"].image = image("clay-normal", arrays["Normal"], folder, data=True)
        nodes["ORM"].image = image("clay-orm", arrays["ORM"], folder, data=True)


def build(pilot, output):
    bpy.ops.wm.open_mainfile(filepath=str(pilot / "source" / "lucky-bamboo-pilot.blend"))
    cane = reduced_part(bpy.data.objects["Cane · seven nodes"], 0, 28, 14, 47)
    bpy.ops.wm.open_mainfile(filepath=str(pilot / "source" / "lucky-bamboo-runtime.blend"))
    root = bpy.data.objects["lucky_bamboo_pilot"]
    fixed = bpy.data.objects["Segmented cane and submerged roots"]
    material = fixed.data.materials[0]
    material.name = "Cane, celadon glaze and potting mix"
    for name in (fixed.name, "Visible glass vessel", "Water surface and meniscus"):
        bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
    root.name = ASSET
    del root["waterline_m"]
    del root["attachment_intersections_verified"]
    root["growing_medium"] = "potting mix"
    root["botanical_reference"] = "https://plants.ces.ncsu.edu/plants/dracaena-sanderiana/"

    profile = ((.058, .005), (.067, .005), (.074, .017), (.078, .027), (.087, .102),
               (.090, .114), (.087, POT_HEIGHT), (.081, POT_HEIGHT), (.076, .115),
               (.073, .102), (.063, .029))
    container = lathe("Rounded celadon clay pot", profile, POT)
    soil = lathe("Potting mix with pale mineral grains", ((.075, .101), (.075, .106)), SOIL, radial=True)
    make_mesh("Cane, hand-painted pottery and soil", [cane, container, soil], material, root)
    repack(material)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.render.threads_mode, scene.render.threads = "FIXED", 4
    camera = scene.camera
    camera.location = (0, -.84, .45)
    focus = Vector((.003, 0, .176))
    camera.rotation_euler = (focus - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.ortho_scale = .46
    bpy.data.objects["Plane"].hide_render = True
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = 320
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 90

    for directory in (output / "runtime", output / "source"):
        directory.mkdir(parents=True, exist_ok=True)
    targets = [root, *root.children_recursive]
    tracks = [track for obj in targets if obj.animation_data for track in obj.animation_data.nla_tracks]
    bpy.ops.object.select_all(action="DESELECT")
    for obj in targets:
        obj.select_set(True)
    for track in tracks:
        track.mute = False
    bpy.context.view_layer.objects.active = root
    glb = output / "runtime" / f"{ASSET}.glb"
    assert bpy.ops.export_scene.gltf(
        filepath=str(glb), export_format="GLB", use_selection=True,
        export_animations=True, export_animation_mode="NLA_TRACKS", export_frame_range=False,
        export_morph_animation=False, export_vertex_color="NONE",
        export_image_format="WEBP", export_image_quality=92,
    ) == {"FINISHED"}
    for track in tracks:
        track.mute = True
    scene.frame_set(1)
    document, _ = read_glb(glb)
    assert {clip["name"] for clip in document["animations"]} == set(CLIPS)
    assert all(len(clip["channels"]) == 2 for clip in document["animations"])
    metrics = validate(glb, morph="wilt_droop")
    scene.render.filepath = f"//../runtime/{ASSET}-preview.webp"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / "source" / f"{ASSET}.blend"))
    bpy.ops.render.render(write_still=True)
    preview = output / "runtime" / f"{ASSET}-preview.webp"
    print("LUCKY_BAMBOO_CLAY " + json.dumps({**metrics, "preview_bytes": preview.stat().st_size,
          "clips": CLIPS, "blender": bpy.app.version_string}), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pilot", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    build(args.pilot.resolve(), args.output.resolve())
