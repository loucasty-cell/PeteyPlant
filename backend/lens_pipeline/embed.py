"""Generate private embeddings for the independent Lens leakage audit."""

import argparse
import json
from pathlib import Path

from .manifest import audit, read_jsonl
from .train_species import LABELS, MODEL, REVISION, embed_photos, load_backbone


def _audit_metadata(rows, images, holdout_sources):
    sources = sorted(set(holdout_sources))
    integrity = audit(rows, images, LABELS, holdout_sources=sources)
    if not integrity["ok"]:
        raise ValueError("manifest audit failed: " + "; ".join(integrity["errors"][:12]))
    return {
        "manifest_sha256": integrity["manifest_sha256"],
        "decoded_images_sha256": integrity["decoded_images_sha256"],
        "model": MODEL,
        "revision": REVISION,
        "holdout_sources": sources,
    }


def read_audit_embeddings(rows, images, embeddings, *, holdout_sources):
    header, *vectors = read_jsonl(embeddings)
    expected = _audit_metadata(rows, images, holdout_sources)
    if header != {"audit": expected}:
        raise ValueError("embedding provenance does not match this audited snapshot; regenerate the vectors")
    return expected, vectors


def write_audit_embeddings(manifest, images, output, *, holdout_sources, allow_download):
    rows = read_jsonl(manifest)
    metadata = _audit_metadata(rows, images, holdout_sources)
    if output.exists():
        raise ValueError("embedding output must be a new file")
    backbone = load_backbone("cpu", allow_download=allow_download)
    embeddings = embed_photos(backbone, images, rows, batch_size=8, device="cpu")
    with output.open("x", encoding="utf-8") as handle:
        handle.write(json.dumps({"audit": metadata}) + "\n")
        for row, vector in zip(rows, embeddings.tolist(), strict=True):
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
