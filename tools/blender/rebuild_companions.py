"""Stage companion candidates outside the checkout. Never promote or overwrite art."""
import argparse
import json
from pathlib import Path
import shutil
import struct
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PILOT = "fishbone-prayer-plant"


def validate(stage):
    candidate = stage / "assets/characters" / PILOT / "candidate"
    data = (candidate / "fishbone-expression-study.glb").read_bytes()
    length, = struct.unpack_from("<I", data, 12)
    doc = json.loads(data[20:20 + length])
    nodes = doc["nodes"]
    curious, = [clip for clip in doc["animations"] if clip["name"] == "Curious"]
    for side in ("-1", "+1"):
        eyes = [node for node in nodes if node.get("name") == "Eye " + side]
        if len(eyes) != 1:
            raise ValueError(f"Expected one Eye {side} control, found {len(eyes)}")
        eye = eyes[0]
        gaze, = [i for i in eye["children"] if nodes[i]["name"].startswith("Gaze offset")]
        if not any(nodes[i]["name"].startswith("Pupil") for i in nodes[gaze]["children"]):
            raise ValueError(f"Missing pupil for eye {side}")
        track, = [c for c in curious["channels"]
                  if c["target"] == {"node": gaze, "path": "translation"}]
        output = doc["accessors"][curious["samplers"][track["sampler"]]["output"]]
        view = doc["bufferViews"][output["bufferView"]]
        start = 28 + length + view.get("byteOffset", 0) + output.get("byteOffset", 0)
        positions = [struct.unpack_from("<3f", data, start + i * view.get("byteStride", 12))
                     for i in range(output["count"])]
        if max(p[0] for p in positions) - min(p[0] for p in positions) < .01:
            raise ValueError(f"Stationary eye {side}")
    print("Both Eye controls contain animated gaze and pupil geometry.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plan", action="store_true")
    parser.add_argument("--only", choices=[PILOT])
    parser.add_argument("--verify-only", type=Path, metavar="STAGE")
    parser.add_argument("--blender", default=shutil.which("blender") or
                        "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe")
    args = parser.parse_args()
    if args.plan:
        for spec in sorted((ROOT / "assets/characters").glob("*/spec.json")):
            print(spec.parent.name, "pilot" if spec.parent.name == PILOT else "awaiting recipe")
    elif args.verify_only:
        validate(args.verify_only)
    elif args.only:
        stage = Path(tempfile.mkdtemp(prefix="petey-pilot-"))
        print("Stage:", stage, flush=True)
        subprocess.run([args.blender, "--disable-autoexec", "-b", "--factory-startup",
                        "--python-exit-code", "1", "-P", str(HERE / "expansion_common.py"),
                        "--", "architecture", "--only", PILOT, "--fishbone-expression-study",
                        "--repo", str(stage)], check=True)
        validate(stage)
    else:
        parser.error("Use --plan, --only fishbone-prayer-plant or --verify-only STAGE")


if __name__ == "__main__":
    main()
