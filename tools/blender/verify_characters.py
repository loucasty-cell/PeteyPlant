"""Check saved source Idle actions and plant attachment points in Blender."""

import json
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
POSE_TOLERANCE = 1e-5


def verify_idle(scene):
    controls = []
    frame_ranges = []
    for obj in scene.objects:
        animation = obj.animation_data
        if not animation:
            continue
        idle = [strip for track in animation.nla_tracks if track.name == "Idle" for strip in track.strips]
        if not idle:
            continue
        assert len(idle) == 1, f"{obj.name} has multiple Idle strips"
        strip = idle[0]
        # Sample the saved action and slot directly to isolate it from other NLA tracks.
        animation.use_nla = False
        animation.action = strip.action
        animation.action_slot = strip.action_slot
        frame_ranges.append(tuple(strip.action.frame_range))
        controls.append(obj)

    assert controls, "Missing Idle action"
    start = min(start for start, _ in frame_ranges)
    end = max(end for _, end in frame_ranges)

    def pose(frame):
        whole = int(frame)
        scene.frame_set(whole, subframe=frame - whole)
        depsgraph = bpy.context.evaluated_depsgraph_get()
        return tuple(
            value for obj in controls for row in obj.evaluated_get(depsgraph).matrix_world for value in row
        )

    def distance(a, b):
        return max(abs(left - right) for left, right in zip(a, b))

    first = pose(start)
    seam = distance(first, pose(end))
    motion = max(distance(first, pose(start + (end - start) * step / 24)) for step in range(1, 24))
    assert seam < POSE_TOLERANCE, f"Idle seam changes pose by {seam:.7f}"
    assert motion > POSE_TOLERANCE, "Idle action is static"
    return seam, motion


def verify_ficus(scene):
    trunk = scene.objects["Tapered, gently leaning trunk"]
    branches = [obj for obj in scene.objects if obj.name.endswith("woody petiole")]
    assert len(branches) == 7, "Expected seven woody petioles"
    anchors = [point.co for point in trunk.data.splines[0].bezier_points]
    for branch in branches:
        assert branch.parent == trunk.parent, f"{branch.name} has a different motion pivot"
        start = branch.data.splines[0].bezier_points[0].co
        assert min((anchor - start).length for anchor in anchors) < 1e-6, f"{branch.name} starts off the trunk"


def verify_begonia(scene):
    canes = [obj for obj in scene.objects if obj.name.startswith("Leaf-scarred cane")]
    petioles = [obj for obj in scene.objects if obj.name.startswith("Begonia petiole")]
    assert len(canes) == 3 and len(petioles) == 6, "Expected three canes and six petioles"
    anchors = [point.co for cane in canes for point in cane.data.splines[0].bezier_points]
    for petiole in petioles:
        start = petiole.data.splines[0].bezier_points[0].co
        assert petiole.parent == canes[0].parent, f"{petiole.name} has a different motion pivot"
        assert min((point - start).length for point in anchors) < 1e-6, f"{petiole.name} starts off the cane"


def verify_orchid(scene):
    def named(prefix):
        return [obj for obj in scene.objects if obj.name.startswith(prefix)]

    def points(curve):
        return [point.co for point in curve.data.splines[0].bezier_points]

    spikes = named("Arching flowering spike")
    pedicels = named("Attached flower pedicel")
    roots = named("Aerial root with silver velamen")
    tips = named("Living green root tip")
    assert len(spikes) == 2 and len(pedicels) == 6
    assert len(roots) == len(tips) == 5
    for branches, anchors in ((pedicels, [p for s in spikes for p in points(s)]),
                              (tips, [points(root)[-1] for root in roots])):
        for branch in branches:
            assert branch.parent == spikes[0].parent, f"{branch.name} has a different motion pivot"
            assert min((point - points(branch)[0]).length for point in anchors) < 1e-6, (
                f"{branch.name} has a gap at its attachment"
            )


def verify_thanksgiving_cactus(scene):
    def pad_cap(pad, index):
        vertices = pad.data.polygons[index].vertices
        return sum((pad.data.vertices[i].co for i in vertices), Vector()) / len(vertices)

    for shoot in range(1, 8):
        pads = [scene.objects[f"Clawed pad {shoot}:{number}"] for number in range(1, 5)]
        assert pad_cap(pads[0], 0).z < 0, f"Shoot {shoot} starts above its soil line"
        for parent, child in zip(pads, pads[1:]):
            assert child.parent == parent.parent, f"{child.name} has a different motion pivot"
            # Measure the two cap centers after undoing the modeled overlap.
            a = pad_cap(parent, -1)
            b = pad_cap(child, 0)
            parent_axis = (a - pad_cap(parent, 0)).normalized()
            child_axis = (pad_cap(child, -1) - b).normalized()
            assert ((a - parent_axis * .012) - (b + child_axis * .012)).length < 1e-6, (
                f"{child.name} has a pad joint gap"
            )
        tube = scene.objects.get(f"Flower tube {shoot}")
        if shoot % 2:
            assert tube and tube.parent == pads[-1].parent, f"Missing terminal tube for shoot {shoot}"
            tip = pad_cap(pads[-1], -1)
            axis = (tip - pad_cap(pads[-1], 0)).normalized()
            assert (tip - axis * .012 - tube.data.splines[0].bezier_points[0].co).length < 1e-6


def verify_spider_plant(scene):
    mother = scene.objects["Mother rosette / sixteen ribbon leaves"]
    rosettes = [mother]
    for index in (1, 2):
        runner = scene.objects[f"Arching stolon {index}"]
        pivot = scene.objects[f"Plantlet {index} pivot"]
        daughter = scene.objects[f"Daughter rosette {index}"]
        assert runner.parent == pivot.parent == mother.parent and daughter.parent == pivot
        assert (runner.data.vertices[-1].co - pivot.location).length < 1e-6, (
            f"{pivot.name} no longer meets its runner"
        )
        rosettes.append(daughter)
    for rosette in rosettes:
        colors = rosette.data.color_attributes["Ribbon pigments"]
        assert colors.domain == "POINT" and len(colors.data) == len(rosette.data.vertices)
        assert {polygon.material_index for polygon in rosette.data.polygons} == {0, 1}
        assert len({tuple(round(channel, 3) for channel in sample.color) for sample in colors.data}) > 40


def verify_peacock(scene):
    crown = scene.objects["Canopy tilt control"]
    pivots = [obj for obj in crown.children if obj.name.endswith(" pulvinus")]
    assert len(pivots) == 8
    for pivot in pivots:
        name = pivot.name.removesuffix(" pulvinus")
        stalk = scene.objects[f"{name} petiole"]
        tip = stalk.data.splines[0].bezier_points[-1].co
        assert (stalk.matrix_world @ tip - pivot.matrix_world.translation).length < 1e-5
        assert scene.objects[name].parent == pivot
    blade = scene.objects["Young wine leaf"].data
    middle = [v.co for v in blade.vertices if .32 < v.co.z < .38]
    depth = max(v.y for v in middle) - min(v.y for v in middle)
    width = max(v.x for v in middle) - min(v.x for v in middle)
    assert depth > .44 * width, "Young blade lost its rolled profile"


def verify_split_leaf(scene):
    crown = scene.objects["Short crown between petiole bases"]
    for number in range(1, 8):
        stalk = scene.objects[f"Split-Leaf Philodendron petiole {number}"]
        blade = scene.objects[f"Split-Leaf Philodendron lamina {number}"]
        assert stalk.parent == blade.parent == crown.parent
        start, tip = [v.co for v in stalk.data.vertices[-2:]]
        assert (start.x ** 2 + start.y ** 2) ** .5 < .096 and -.065 < start.z < .094
        assert min((v.co - tip).length for v in blade.data.vertices) < .025


def verify_areca_palm(scene):
    crown = scene.objects["Palm cane performance"]
    cane_tips = []
    for index in range(5):
        cane = scene.objects[f"Cluster cane {index}"]
        shaft = scene.objects[f"Crownshaft {index}"]
        assert cane.parent == shaft.parent == crown
        tip = cane.data.vertices[-1].co
        shaft_at_cane_tip = sum((vertex.co for vertex in shaft.data.vertices[22:33]), Vector()) / 11
        assert (shaft_at_cane_tip - tip).length < 1e-5, f"{shaft.name} no longer meets its cane"
        cane_tips.append(tip)

    fronds = [obj for obj in crown.children if obj.type == "EMPTY"]
    assert len(fronds) == 9, "Expected nine fronds on the five-cane cluster"
    for pivot in fronds:
        rachis = scene.objects[f"{pivot.name} tapered rachis"]
        leaflets = scene.objects[f"{pivot.name} · paired feather leaflets"]
        assert rachis.parent == leaflets.parent == pivot
        assert min((pivot.location - tip).length for tip in cane_tips) < 1e-5
        assert rachis.data.vertices[-2].co.length < 1e-5

        # The seven-sided rachis has three basal rings, then one ring at each blade root.
        rings = rachis.data.vertices[:-2]
        blade_positions = [sum((vertex.co for vertex in rings[i:i+7]), Vector()) / 7
                           for i in range(21, len(rings) - 7, 7)]
        assert len(leaflets.data.vertices) == len(blade_positions) * 29
        for index, position in enumerate(blade_positions):
            base = leaflets.data.vertices[index*29:index*29+4]
            center = sum((vertex.co for vertex in base), Vector()) / 4
            assert (center - position).length < .001, f"{leaflets.name} has a detached blade"

        colors = leaflets.data.color_attributes["Leaf pigments"]
        assert colors.domain == "POINT" and len(colors.data) == len(leaflets.data.vertices)
        topology = bmesh.new()
        try:
            topology.from_mesh(leaflets.data)
            assert all(edge.is_manifold for edge in topology.edges), f"{leaflets.name} has an open blade"
            assert topology.calc_volume(signed=True) > 0, f"{leaflets.name} has inverted normals"
        finally:
            topology.free()


def verify_flytrap(scene):
    moving = []
    for index in range(1, 8):
        hinge = scene.objects[f"Trap hinge {index:02}"]
        midrib = scene.objects[f"Shared trap midrib {index:02}"]
        assert midrib.parent == hinge, f"{midrib.name} has a different pivot"
        for side in (1, -1):
            lobe = scene.objects[f"Trap {index:02} lobe {side:+}"]
            mesh = scene.objects[f"Trap blade {index:02} {side:+} and cilia"]
            assert lobe.parent == hinge and mesh.parent == lobe
            assert min(side * (lobe.matrix_basis @ mesh.matrix_basis @ v.co).y for v in mesh.data.vertices) > 0, (
                f"{lobe.name} crosses its hinge seam at rest"
            )
            if index == 2:
                animation = lobe.animation_data
                notice, = [strip for track in animation.nla_tracks if track.name == "Notice" for strip in track.strips]
                animation.use_nla = False
                animation.action = notice.action
                animation.action_slot = notice.action_slot
                moving.append((lobe, mesh, side, tuple(notice.action.frame_range), lobe.rotation_euler.x))

    for lobe, mesh, side, (start, end), initial in moving:
        peak = 0
        for step in range(19):
            frame = start + (end - start) * step / 18
            scene.frame_set(int(frame), subframe=frame - int(frame))
            peak = max(peak, side * (lobe.rotation_euler.x - initial))
            assert min(side * (lobe.matrix_basis @ mesh.matrix_basis @ v.co).y for v in mesh.data.vertices) > 0, (
                f"{lobe.name} crosses its hinge seam at frame {frame}"
            )
        assert peak > .25 and abs(lobe.rotation_euler.x - initial) < 1e-5, (
            f"{lobe.name} does not close and reopen in Notice"
        )


def main():
    specs = sorted((ROOT / "assets/characters").glob("*/spec.json"))
    assert specs, "Missing character specs"
    for path in specs:
        spec = json.loads(path.read_text(encoding="utf-8"))
        bpy.ops.wm.open_mainfile(filepath=str(ROOT / spec["source"]), use_scripts=False)
        scene = bpy.context.scene
        try:
            seam, motion = verify_idle(scene)
            if spec["id"] == "ficus":
                verify_ficus(scene)
            if spec["id"] == "polka-dot-begonia":
                verify_begonia(scene)
            if spec["id"] == "moth-orchid":
                verify_orchid(scene)
            if spec["id"] == "thanksgiving-cactus":
                verify_thanksgiving_cactus(scene)
            if spec["id"] == "spider-plant":
                verify_spider_plant(scene)
            if spec["id"] == "areca-palm":
                verify_areca_palm(scene)
            if spec["id"] == "peacock-plant":
                verify_peacock(scene)
            if spec["id"] == "split-leaf-philodendron":
                verify_split_leaf(scene)
            if spec["id"] == "venus-flytrap":
                verify_flytrap(scene)
        except AssertionError as error:
            raise AssertionError(f"{spec['id']}: {error}") from error
        print(f"{spec['id']}: Idle seam {seam:.7f}, sampled motion {motion:.5f}", flush=True)


if __name__ == "__main__":
    main()
