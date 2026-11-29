"""Build the Venus flytrap companion and its browser assets in Blender."""

import argparse
import json
import math
import sys
from pathlib import Path

from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_monstera import empty, material, pose_track
from expansion_common import export
from expansion_foliage import finish, linear, pigment_material, tube


def add_tapered_hair(vertices, faces, pigments, start, bend, tip, radius, tint):
    direction = (tip - start).normalized()
    side = direction.cross(Vector((1, 0, 0))).normalized()
    normal = direction.cross(side)
    offset = len(vertices)
    for point, width in ((start, radius), (bend, radius * .47)):
        for edge in range(5):
            angle = math.tau * edge / 5
            vertices.append(point + width * (math.cos(angle) * side + math.sin(angle) * normal))
    vertices.append(tip)
    pigments.extend([tint] * 11)
    faces.append(tuple(offset + edge for edge in reversed(range(5))))
    for edge in range(5):
        following = (edge + 1) % 5
        faces.append((offset + edge, offset + following, offset + following + 5, offset + edge + 5))
        faces.append((offset + edge + 5, offset + following + 5, offset + 10))


def plate(name, parent, material, sample, *, rows=20, columns=8, details=None):
    vertices, faces, pigments = [], [], []
    for surface in (1, -1):
        for i in range(rows + 1):
            for j in range(columns + 1):
                point, tint = sample(i / rows, j / columns, surface)
                vertices.append(point)
                pigments.append(tint)
    stride = columns + 1
    count = (rows + 1) * stride
    for i in range(rows):
        for j in range(columns):
            a = i * stride + j
            quad = (a, a + 1, a + stride + 1, a + stride)
            faces.extend((quad, tuple(count + index for index in reversed(quad))))
    perimeter = (
        list(range(stride))
        + [i * stride + columns for i in range(1, rows + 1)]
        + [rows * stride + j for j in reversed(range(columns))]
        + [i * stride for i in reversed(range(1, rows))]
    )
    for a, b in zip(perimeter, perimeter[1:] + perimeter[:1]):
        faces.append((a, count + a, count + b, b))
    if details:
        details(vertices, faces, pigments)
    return finish(name, vertices, faces, material, parent, pigments)


def rosette(crown):
    skin = pigment_material(crown, "peperomia-cuticle")
    midrib = material("Green trap midrib", "859d4c", .62)
    green, lime, shade, rose, red = map(linear, ("62883d", "a6b553", "455d36", "a4394e", "6b1d36"))
    # Short peripheral leaves and longer upright ones share a basal rosette.
    leaves = ((-64, .73, .72, .28), (6, .93, .94, .31), (66, .82, .68, .28),
              (124, .72, .34, .25), (181, .65, .26, .22), (235, .65, .43, .23),
              (293, .54, .61, .24))
    for index, (bearing, reach, rise, scale) in enumerate(leaves, 1):
        angle = math.radians(bearing)
        leaf = empty(f"Rosette leaf {index:02}", crown)
        leaf.rotation_euler.z = angle
        leaf.location = (.047 * math.cos(angle), .047 * math.sin(angle), -.018)

        def stalk(t, u, surface):
            spread = 2 * u - 1
            span = .018 + .086 * math.sin(math.pi * t) ** .88 + .012 * t
            center = max(0, 1 - abs(spread) * 5)
            height = rise * t ** 1.24 + .052 * math.sin(math.pi * t)
            point = Vector((reach * t, spread * span, height + .015 * (1 - spread * spread) + surface * .005))
            tint = (green if surface > 0 else shade).lerp(lime, .29 * center + .21 * t)
            return point, tint

        plate(f"Flattened leaf stalk {index:02}", leaf, skin, stalk, rows=13, columns=6)
        hinge = empty(f"Trap hinge {index:02}", leaf)
        hinge.location = (reach - .01, 0, rise + .008)
        hinge.rotation_euler = (.23 + .17 * math.sin(index), -.38 - .29 * math.sin(index * 1.9), 0)
        if index == 1:
            hinge.rotation_euler.y = .68
        if index == 2:
            hinge.rotation_euler.x = .82
        tube(hinge, f"Shared trap midrib {index:02}",
             [(scale * point, 0, -.006) for point in (-.215, .0, .64, 1.255)],
             .015, midrib, sides=6, taper=(.78, 1, 1, .73))
        for sign in (1, -1):
            lobe = empty(f"Trap {index:02} lobe {sign:+}", hinge)
            lobe.rotation_euler.x = .38 * sign

            def lobe_surface(t, u, surface):
                arc = math.sin(math.pi * t) ** .59
                width = scale * (.036 + .70 * arc) * (1.04 + .13 * math.sin(math.tau * t))
                across = .014 + .986 * u
                x = scale * (1.52 * t - .24 + .13 * across * math.sin(math.tau * t))
                y = sign * (across * width + .007)
                z = scale * arc * (-.13 * math.sin(math.pi * u) + .082 * u * u)
                depth = scale * (.008 + .013 * arc) * surface
                pigment = math.sin(math.pi * u) ** .42 * arc ** .56
                if surface > 0:
                    crimson = rose.lerp(red, .37 + .17 * math.sin(23 * t + 6 * u + index))
                    tint = green.lerp(lime, .47 * u).lerp(crimson, min(.99, 1.37 * pigment))
                else:
                    tint = shade.lerp(green, .54 + .26 * math.sin(math.pi * u))
                return Vector((x, y, z + depth)), tint

            def hairs(vertices, faces, pigments):
                for tooth in range(15):
                    t = .075 + .85 * tooth / 14
                    start, _ = lobe_surface(t, 1, 1)
                    length = scale * (.128 + .217 * math.sin(math.pi * t)) * (.94 + .11 * math.sin(tooth * 2.3))
                    bend = start + Vector((.043 * length, sign * .20 * length, .50 * length))
                    tip = start + Vector((.24 * length, sign * .13 * length, length))
                    add_tapered_hair(vertices, faces, pigments, start, bend, tip, .015 * scale, lime)
                for t, u in ((.34, .48), (.56, .38), (.66, .55)):
                    start, _ = lobe_surface(t, u, 1)
                    tip = start + scale * Vector((.021, -.018 * sign, .071))
                    add_tapered_hair(vertices, faces, pigments, start, start.lerp(tip, .52), tip, .006 * scale, rose)

            plate(f"Trap blade {index:02} {sign:+} and cilia", lobe, skin, lobe_surface, details=hairs)
            if index == 2:
                # A stylized greeting is isolated from every care state.
                pose_track(lobe, "Notice", "rotation_euler", [
                    (1, (.38 * sign, 0, 0)), (8, (.91 * sign, 0, 0)),
                    (16, (.79 * sign, 0, 0)), (30, (.38 * sign, 0, 0)), (37, (.38 * sign, 0, 0)),
                ])


MODEL = {
    "id": "venus-flytrap", "species": "Dionaea muscipula", "common": "Venus Flytrap", "build": rosette,
    "note": "Low rosette with flattened stalks, hinged leaves, crimson interiors and comb-like cilia.",
    "pot": ("78967b", "4f6851"), "fallback": 4,
    "sources": (
        "https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A275898-2/general-information",
        "https://plants.ces.ncsu.edu/plants/dionaea-muscipula/",
    ),
}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--review-dir", type=Path)
    parser.add_argument("--samples", type=int, default=8)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if args.review_dir:
        args.review_dir = args.review_dir.resolve()
        args.review_dir.mkdir(parents=True, exist_ok=True)
    repo = args.repo.resolve()
    spec = repo / "assets/characters" / MODEL["id"] / "spec.json"
    published = spec.is_file() and json.loads(spec.read_text(encoding="utf-8"))["status"] == "INTEGRATED"
    export(MODEL, repo, args.review_dir, args.samples, published)
