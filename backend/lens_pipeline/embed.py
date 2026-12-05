"""Generate private embeddings for the independent Lens leakage audit."""

import argparse
import json
from pathlib import Path

from .manifest import audit, read_jsonl
from .train_species import LABELS, embed_photos, load_backbone


def write_audit_embeddings(manifest, images, output, *, holdout_sources, allow_download):
    rows = read_jsonl(manifest)
    integrity = audit(rows, images, LABELS, holdout_sources=holdout_sources)
    if not integrity["ok"]:
        raise ValueError("manifest audit failed: " + "; ".join(integrity["errors"][:12]))
    if output.exists():
        raise ValueError("embedding output must be a new file")
    samples = [row for row in rows if row["split"] in {"train", "test"}]
    backbone = load_backbone("cpu", allow_download=allow_download)
    embeddings = embed_photos(backbone, images, samples, batch_size=8, device="cpu")
    with output.open("x", encoding="utf-8") as handle:
        for row, vector in zip(samples, embeddings.tolist(), strict=True):
            handle.write(json.dumps({"id": row["id"], "embedding": vector}, allow_nan=False) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", required=True, type=Path)
    parser.add_argument("--images", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--holdout-source", action="append", required=True)
    parser.add_argument("--allow-download", action="store_true")
    args = parser.parse_args()
    try:
        write_audit_embeddings(
            args.manifest, args.images, args.output,
            holdout_sources=args.holdout_source, allow_download=args.allow_download,
        )
    except (ValueError, OSError, ImportError, RuntimeError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
