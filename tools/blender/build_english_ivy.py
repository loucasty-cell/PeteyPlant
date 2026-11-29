"""Build the juvenile trailing English ivy companion in Blender."""

import argparse
import json
import math
import sys
from pathlib import Path

from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_monstera import material
from expansion_common import export
from expansion_foliage import finish, linear, pigment_material, tube


IVY_OUTLINE = (
    (-.36, -.10), (-.63, .12), (-.89, .32), (-.55, .38), (-.31, .40),
    (-.50, .69), (-.66, .99), (-.32, .89), (-.13, .78), (.02, 1.29),
    (.22, .80), (.36, .88), (.67, .97), (.56, .70), (.38, .43), (.58, .39),
    (.86, .34), (.65, .11), (.36, -.12), (.17, -.12), (0, -.036), (-.17, -.10),
)
VEINS = tuple(Vector(IVY_OUTLINE[index]) for index in (2, 6, 9, 12, 16))


def ivy_leaf(parent, name, at, forward, outward, size, seed, skin):
    side = forward.cross(outward).normalized()
    normal = side.cross(forward).normalized()
    base, light, bottom, tip = map(linear, ("2e583a", "9dac73", "5f7545", "608849"))
    vertices, faces, colors = [], [], []
    outline = [
        Vector(point).lerp(Vector(IVY_OUTLINE[(i + 1) % len(IVY_OUTLINE)]), part / 2)
        for i, point in enumerate(IVY_OUTLINE) for part in range(2)
    ]
    rings = 7
    for surface in (1, -1):
        for ring in range(rings):
            radius = .018 + .982 * ring / (rings - 1)
            for point in outline:
                x, y = radius * point
                flat = Vector((x, y))
                vein = max(
                    math.exp(-((
                        (flat - axis * max(0, min(1, flat.dot(axis) / axis.length_squared))).length / .028
                    ) ** 2)) for axis in VEINS
                )
                waviness = .045 * math.sin(x * 11 + y * 4 + seed) * radius * radius
                relief = .069 * y - .063 * x * x - .049 * y * y + waviness + .015 * vein
                vertices.append(at + size * (side * x + forward * y + normal * (relief + surface * .014)))
                pigment = bottom if surface < 0 else base.lerp(tip, .38 + .20 * math.sin(seed + 4 * x + y))
                colors.append(pigment.lerp(light, vein * .62 * (1 - .31 * radius)))
    perimeter = len(outline)
    layer = perimeter * rings
    for column in range(perimeter):
        following = (column + 1) % perimeter
        for row in range(rings - 1):
            p = row * perimeter + column
            q = row * perimeter + following
            quad = (p, p + perimeter, q + perimeter, q)
            faces.append(quad)
            faces.append(tuple(layer + vertex for vertex in reversed(quad)))
        a = layer - perimeter + column
        b = layer - perimeter + following
        faces.append((a, b, b + layer, a + layer))
    faces.extend((tuple(range(perimeter)), tuple(layer + n for n in reversed(range(perimeter)))))
    finish(name, vertices, faces, skin, parent, colors)


def trailing_ivy(crown):
    vine_material = material("Purple-green ivy shoots", "5c5640", .57)
    stalk_material = material("Pale green ivy petioles", "768452", .53)
    skin = pigment_material(crown, "heartleaf-veins")
    shoots = ((-23, .92, .88, 6), (191, 1.06, .86, 6), (127, .81, .69, 5),
              (53, .88, .60, 5), (268, .71, .27, 4))
    up = Vector((0, 0, 1))
    for shoot, (angle, reach, hanging, count) in enumerate(shoots, 1):
        radians = math.radians(angle)
        heading = Vector((math.cos(radians), math.sin(radians), 0))
        across = up.cross(heading)

        def path(t):
            return (heading * (.09 + reach * math.sin(1.36 * t))
                    + across * (.085 * math.sin(6 * t + shoot) * t)
                    + up * (-.027 + .53 * math.sin(math.pi * t) - hanging * t ** 2.3))

        tube(crown, f"Ivy trailing shoot {shoot}", [path(n / 26) for n in range(27)], .015, vine_material)
        for index in range(count):
            t = .16 + .79 * index / (count - 1)
            at = path(t)
            alternating = -1 if index % 2 else 1
            fan = (heading * .56 + across * (.79 * alternating)).normalized()
            end = at + fan * (.146 - .052 * t) + up * (.085 - .065 * t)
            tube(crown, f"Ivy petiole {shoot}.{index + 1}", [at, at.lerp(end, .52) + up * .023, end],
                 .009, stalk_material, sides=6)
            forward = (fan * .72 + up * (-.53 - .36 * t)).normalized()
            face = (heading * (.60 + .14 * math.cos(index + shoot)) + up * .76).normalized()
            size = (.198 + .044 * math.sin(index * 1.9 + shoot)) * (1.17 - .40 * t)
            ivy_leaf(crown, f"Juvenile ivy blade {shoot}.{index + 1}", end, forward, face, size, index + shoot, skin)


MODEL = {
    "id": "english-ivy", "species": "Hedera helix", "common": "English Ivy", "build": trailing_ivy,
    "note": "Juvenile trailing shoots with alternating, leathery lobed leaves and palmate pale veins.",
    "pot": ("bc9e8e", "8c695f"), "fallback": 1,
    "sources": (
        "https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A90723-1/general-information",
        "https://ask.ifas.ufl.edu/publication/ep243",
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
