import json
import subprocess
import sys

import numpy as np
import pytest
from PIL import Image

from lens_pipeline import embed


@pytest.fixture
def frozen_photos(tmp_path):
    rng = np.random.default_rng(83)
    rows = []
    for split in ("val", "test", "train"):
        path = f"{split}.png"
        Image.fromarray(rng.integers(0, 256, (160, 160, 3), dtype=np.uint8)).save(tmp_path / path)
        rows.append({
            "id": split, "path": path, "species_id": embed.LABELS[0], "split": split, "domain": "indoor",
            "plant_instance_id": split, "cluster_id": split, "source_id": split,
            "source_url": "fixture", "creator": "pytest", "license": "test-only",
            "rights_review": "approved", "human_reviewed": True, "original": True,
        })
    manifest = tmp_path / "frozen.jsonl"
    manifest.write_text("\n".join(map(json.dumps, rows)), encoding="utf-8")
    return manifest, rows


def test_export_keeps_vectors_aligned_with_all_frozen_splits(tmp_path, frozen_photos, monkeypatch):
    manifest, rows = frozen_photos
    backbone = object()
    vectors = np.array([[1, 2], [3, 4], [5, 6]])

    def load(device, *, allow_download):
        assert device == "cpu"
        assert not allow_download
        return backbone

    def extract(model, root, records, *, batch_size, device):
        assert model is backbone
        assert root == tmp_path
        assert records == rows
        assert batch_size > 0 and device == "cpu"
        return vectors

    monkeypatch.setattr(embed, "load_backbone", load)
    monkeypatch.setattr(embed, "embed_photos", extract)
    output = tmp_path / "embeddings.jsonl"
    embed.write_audit_embeddings(manifest, tmp_path, output, holdout_sources=["test"], allow_download=False)
    metadata, aligned = embed.read_audit_embeddings(rows, tmp_path, output, holdout_sources=["test"])
    assert metadata["model"] == embed.MODEL
    assert metadata["revision"] == embed.REVISION
    assert aligned == [
        {"id": row["id"], "embedding": vector}
        for row, vector in zip(rows, vectors.tolist(), strict=True)
    ]
    with pytest.raises(ValueError, match="new file"):
        embed.write_audit_embeddings(manifest, tmp_path, output, holdout_sources=["test"], allow_download=False)



def test_export_is_bound_to_actual_pixels_and_manifest(tmp_path, frozen_photos, monkeypatch):
    manifest, rows = frozen_photos
    monkeypatch.setattr(embed, "load_backbone", lambda *_args, **_kwargs: object())
    monkeypatch.setattr(embed, "embed_photos", lambda *_args, **_kwargs: np.ones((3, 2)))
    output = tmp_path / "embeddings.jsonl"
    embed.write_audit_embeddings(manifest, tmp_path, output, holdout_sources=["test"], allow_download=False)

    changed_manifest = [{**rows[0], "creator": "updated"}, *rows[1:]]
    with pytest.raises(ValueError, match="provenance does not match"):
        embed.read_audit_embeddings(changed_manifest, tmp_path, output, holdout_sources=["test"])
    with Image.open(tmp_path / rows[0]["path"]) as source:
        changed = source.copy()
    changed.putpixel((0, 0), (0, 0, 0))
    changed.save(tmp_path / rows[0]["path"])
    with pytest.raises(ValueError, match="provenance does not match"):
        embed.read_audit_embeddings(rows, tmp_path, output, holdout_sources=["test"])


def test_export_refuses_failed_audit_before_loading_model(tmp_path, frozen_photos, monkeypatch):
    manifest, rows = frozen_photos
    rows[1]["rights_review"] = "pending"
    manifest.write_text("\n".join(map(json.dumps, rows)), encoding="utf-8")
    monkeypatch.setattr(embed, "load_backbone", lambda *_args, **_kwargs: pytest.fail("loaded model before audit"))
    output = tmp_path / "embeddings.jsonl"
    with pytest.raises(ValueError, match="rights review is required"):
        embed.write_audit_embeddings(manifest, tmp_path, output, holdout_sources=["test"], allow_download=False)
    assert not output.exists()


def test_leakage_cli_returns_nonzero_and_retains_report(tmp_path, frozen_photos, monkeypatch):
    manifest, _ = frozen_photos
    monkeypatch.setattr(embed, "load_backbone", lambda *_args, **_kwargs: object())
    monkeypatch.setattr(embed, "embed_photos", lambda *_args, **_kwargs: np.ones((3, 2)))
    output = tmp_path / "embeddings.jsonl"
    report = tmp_path / "report.json"
    embed.write_audit_embeddings(manifest, tmp_path, output, holdout_sources=["test"], allow_download=False)
    command = [
        sys.executable, "-m", "lens_pipeline.stress", "leakage", "--manifest", str(manifest),
        "--images", str(tmp_path), "--holdout-source", "test", "--embeddings", str(output),
        "--output", str(report),
    ]

    result = subprocess.run(command, capture_output=True, check=False)
    assert result.returncode == 1, result.stderr
    payload = json.loads(report.read_text(encoding="utf-8"))
    assert payload["embedding_audit"]["revision"] == embed.REVISION
    assert payload["flagged_test_images"] == payload["test_images"] == 1
    assert subprocess.run(command, capture_output=True, check=False).returncode == 1
    assert json.loads(report.read_text(encoding="utf-8")) == payload
