from fastapi.testclient import TestClient

import main


def test_garden_species_exposes_advice_status_and_sorts_verified_first():
    client = TestClient(main.app)
    resp = client.get("/api/v1/garden/species")
    assert resp.status_code == 200
    entries = resp.json()
    assert len(entries) == 105
    assert len({entry["id"] for entry in entries}) == len(entries)
    assert all(entry["advice_status"] in {"verified", "none"} for entry in entries)
    verified = [entry for entry in entries if entry["advice_status"] == "verified"]
    assert len(verified) == 31
    # Verified entries appear before unverified entries.
    statuses = [entry["advice_status"] for entry in entries]
    assert statuses == ["verified"] * 31 + ["none"] * 74


def test_yangon_catalog_separates_placements_and_appearance_from_care():
    client = TestClient(main.app)
    entries = {entry["id"]: entry for entry in client.get("/api/v1/garden/species").json()}
    candidates = [entry for entry in entries.values() if "yangonClimateProfile" in entry]
    assert len(candidates) == 20
    assert len({entry["modelSpec"]["assetId"] for entry in candidates}) == 20
    assert all(entry["advice_status"] == "none" for entry in candidates)
    assert all(entry["yangonClimateProfile"] == {"status": "pending_local_validation"} for entry in candidates)
    assert entries["Fittonia albivenis"]["modelSpec"]["assetId"] == "nerve-plant"
    assert "Ceriman" in entries["Monstera deliciosa"]["aliases"]
    assert entries["Peperomia argyraea"]["aliases"][0] == "Peperomia argyreia"
    assert entries["Stephania pierrei"]["aliases"] == ["Stephania erecta"]
    assert entries["Phalaenopsis amabilis"]["pickerGroup"] == entries["Phalaenopsis aphrodite"]["pickerGroup"]
    assert entries["Phalaenopsis aphrodite"]["discoverability"] == "search_only"
    assert entries["Macodes petola"]["name"] == entries["Ludisia discolor"]["name"] == "Jewel Orchid"
    assert entries["Ludisia discolor"]["advice_status"] == "none"
    assert entries["Ludisia discolor"]["aliases"] == ["Haemaria discolor"]
    assert "modelSpec" not in entries["Ludisia discolor"]
    assert entries["Fittonia albivenis"]["petToxicity"] == {
        "status": "non_toxic",
        "source": "https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants/nerve-plant",
    }
    assert entries["Cereus peruvianus"]["acceptedName"] == "Cereus repandus"
    assert entries["Ravenea rivularis"]["discoverability"] == "saved_only"
    assert entries["Vanda coerulea"]["placement"] == "bright_balcony"
    assert entries["Dionaea muscipula"]["placement"] == "outdoor_warning"
    assert entries["Thaumatophyllum bipinnatifidum"]["name"] == "Split-Leaf Philodendron"
    assert entries["Monstera siltepecana"]["name"] == "Silver Monstera"
    assert entries["Scindapsus pictus"]["name"] == "Satin Pothos"
    skin_families = [entry["cultivarVariants"] for entry in entries.values() if entry.get("cultivarVariants")]
    assert len(skin_families) == 6
    assert len([skin for family in skin_families for skin in family if skin["status"] == "planned"]) == 8
