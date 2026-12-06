from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from main import app
from services import garden

ROOT = "/api/v1/garden"


@pytest.fixture
def clock(tmp_path, monkeypatch):
    monkeypatch.setenv("PETEY_GARDEN_DB", str(tmp_path / "garden.sqlite"))
    clock = [datetime(2026, 11, 24, 8, tzinfo=timezone.utc)]
    monkeypatch.setattr(garden, "now", lambda: clock[0])
    return clock


def add(client, key, plant_id, species="Monstera deliciosa", drainage="yes", name="Monty"):
    return client.post(ROOT + "/plants", headers=key, json={
        "id": plant_id, "name": name, "species_id": species, "drainage": drainage,
    })


def care(client, key, plant_id, kind, event_id=None):
    return client.post(ROOT + f"/plants/{plant_id}/care", headers=key, json={
        "id": event_id or str(uuid4()), "kind": kind,
    })


def save_dry_checkup(client, key, plant_id):
    path = ROOT + f"/plants/{plant_id}"
    revision = client.get(path + "/checkup", headers=key).json()["based_on"]
    return client.post(path + f"/assessments/{uuid4()}/confirm", headers=key, json={
        "soil": "dry", "inspection_depth": "recommended", "standing_water": "no",
        "based_on": revision, "captured_at": garden.now().isoformat(),
    })


def test_plant_and_care_survive_new_requests_without_duplicate_entries(clock):
    key = {"X-Petey-Garden": str(uuid4())}
    plant_id, another_id, event_id = (str(uuid4()) for _ in range(3))
    with TestClient(app) as client:
        assert add(client, key, plant_id).json()["status"] == "check"
        assert add(client, key, plant_id).status_code == 200
        assert add(client, key, plant_id, name="Another name").status_code == 409
        assert add(client, key, another_id, name="Window Monstera").status_code == 200
        wet = care(client, key, plant_id, "moist").json()
        assert wet["status"] == "wait"
        assert datetime.fromisoformat(wet["next_check_at"]) == clock[0] + timedelta(days=1)
    with TestClient(app) as client:
        saved = client.get(ROOT + "/plants", headers=key).json()
        assert [(p["id"], p["status"]) for p in saved] == [(plant_id, "wait"), (another_id, "check")]
        clock[0] += timedelta(days=1)
        assert client.get(ROOT + "/plants", headers=key).json()[0]["status"] == "check"
        dry = save_dry_checkup(client, key, plant_id).json()
        assert dry["status"] == "ready"
        assert dry["watering_source"].startswith("https://")
        first = care(client, key, plant_id, "watered", event_id).json()
        assert first["status"] == "rest"
        assert care(client, key, plant_id, "watered", event_id).json() == first
        assert care(client, key, plant_id, "moist", event_id).status_code == 409
    with TestClient(app) as client:
        saved = client.get(ROOT + "/plants", headers=key).json()
        assert [event["kind"] for event in saved[0]["history"]] == ["watered", "dry", "moist"]
        assert saved[1]["history"] == []


def test_private_garden_responses_are_not_cacheable(clock):
    key = {"X-Petey-Garden": str(uuid4())}
    plant_id = str(uuid4())
    with TestClient(app) as client:
        assert add(client, key, plant_id).headers.get("Cache-Control") == "no-store"
        path = ROOT + f"/plants/{plant_id}/checkup"
        assert client.get(ROOT + "/plants", headers=key).headers.get("Cache-Control") == "no-store"
        assert client.get(path, headers=key).headers.get("Cache-Control") == "no-store"
        missing = client.get(path, headers={"X-Petey-Garden": str(uuid4())})
        assert missing.status_code == 404
        assert missing.headers.get("Cache-Control") == "no-store"
        assert client.get(ROOT + "/species").headers.get("Cache-Control") is None


@pytest.mark.parametrize(("species", "drainage"), [(None, "yes"), ("Monstera deliciosa", "unknown"), ("Dracaena trifasciata", "yes")])
def test_dry_alone_cannot_trigger_watering_without_supported_context(clock, species, drainage):
    key = {"X-Petey-Garden": str(uuid4())}
    plant_id = str(uuid4())
    with TestClient(app) as client:
        assert add(client, key, plant_id, species, drainage).status_code == 200
        assert care(client, key, plant_id, "dry").json()["status"] == "details"
        assert care(client, key, plant_id, "unsure").json()["status"] == "check"


def test_garden_identity_without_a_care_model(clock):
    key = {"X-Petey-Garden": str(uuid4())}
    with TestClient(app) as client:
        saved = add(client, key, str(uuid4()), "Begonia maculata", "yes")
        assert saved.status_code == 200
        assert saved.json()["common_name"] == "Polka Dot Begonia"
        assert saved.json()["watering_guidance"] is None
        assert saved.json()["watering_source"] is None


def test_yangon_and_legacy_catalog_ids_keep_separate_saved_identities(clock):
    key = {"X-Petey-Garden": str(uuid4())}
    species_ids = [
        "Fittonia albivenis", "Phalaenopsis amabilis", "Phalaenopsis aphrodite",
        "Macodes petola", "Ludisia discolor", "Ravenea rivularis", "Dionaea muscipula",
    ]
    with TestClient(app) as client:
        for species_id in species_ids:
            saved = add(client, key, str(uuid4()), species_id)
            assert saved.status_code == 200
            assert saved.json()["species_id"] == species_id
        plants = client.get(ROOT + "/plants", headers=key).json()
        assert [plant["species_id"] for plant in plants] == species_ids
        fittonia = plants[0]
        assert fittonia["common_name"] == "Nerve Plant"
        assert fittonia["watering_source"] is None
        assert save_dry_checkup(client, key, fittonia["id"]).json()["status"] != "ready"


def test_wet_mix_and_standing_water_stay_separate_until_observation_expires(clock):
    key = {"X-Petey-Garden": str(uuid4())}
    plant_id = str(uuid4())
    path = ROOT + f"/plants/{plant_id}"
    with TestClient(app) as client:
        assert add(client, key, plant_id).status_code == 200
        observed_at = clock[0] - timedelta(minutes=20)
        wet_checkup = {"soil": "wet", "based_on": None, "captured_at": observed_at.isoformat()}
        wet = client.post(path + f"/assessments/{uuid4()}/confirm", headers=key, json=wet_checkup).json()
        assert wet["active_conditions"] == ["wet_potting_mix"]
        assert wet["watering_locked"] is False
        assert wet["lock_reason"] is None
        assert datetime.fromisoformat(wet["assessment_updated_at"]) == observed_at

        observed_at = clock[0]
        standing_checkup = {
            "soil": "wet", "standing_water": "yes",
            "based_on": wet["history"][0]["id"], "captured_at": observed_at.isoformat(),
        }
        both = client.post(path + f"/assessments/{uuid4()}/confirm", headers=key, json=standing_checkup).json()
        assert both["status"] == "wait"
        assert both["active_conditions"] == ["standing_water", "wet_potting_mix"]
        assert both["watering_locked"] is True
        assert "Empty standing water" in both["lock_reason"]
        assert both["watering_advice_expires_at"] is None
        assert client.get(ROOT + "/plants", headers=key).json() == [both]

        clock[0] += timedelta(days=1)
        recheck = client.get(ROOT + "/plants", headers=key).json()[0]
        assert recheck["status"] == "check"
        assert recheck["active_conditions"] == []
        assert recheck["watering_locked"] is False
        assert recheck["lock_reason"] is None
        assert recheck["history"] == both["history"]


def test_owner_can_store_or_clear_per_plant_container_context_without_creating_a_dose(clock):
    headers = {"X-Petey-Garden": str(uuid4())}
    other = {"X-Petey-Garden": str(uuid4())}
    plant_id = str(uuid4())
    path = ROOT + f"/plants/{plant_id}"
    with TestClient(app) as client:
        initial = add(client, headers, plant_id).json()
        assert initial["container_volume_ml"] is None
        assert initial["potting_mix"] is None
        for value in (0, -1, 1.5, "1800", True, 1_000_001):
            assert client.patch(path, headers=headers, json={"container_volume_ml": value}).status_code == 422
        assert client.patch(path, headers=headers, json={"potting_mix": " "}).status_code == 422
        assert client.patch(path, headers=other, json={"container_volume_ml": 1800}).status_code == 404

        ready = save_dry_checkup(client, headers, plant_id).json()
        assert ready["status"] == "ready"
        updated = client.patch(path, headers=headers, json={
            "container_volume_ml": 1800,
            "potting_mix": " Bark and coir ",
        }).json()
        assert updated["container_volume_ml"] == 1800
        assert updated["potting_mix"] == "Bark and coir"
        assert updated["status"] == "ready"
        assert updated["history"] == ready["history"]
        assert not any(field.startswith("recommended_water") for field in updated)

        renamed = client.patch(path, headers=headers, json={"name": "Window Monstera"}).json()
        assert renamed["container_volume_ml"] == 1800
        assert renamed["potting_mix"] == "Bark and coir"
        assert client.get(ROOT + "/plants", headers=headers).json() == [renamed]

        cleared = client.patch(path, headers=headers, json={"container_volume_ml": None, "potting_mix": None}).json()
        assert cleared["container_volume_ml"] is None
        assert cleared["potting_mix"] is None
        assert cleared["history"] == ready["history"]


def test_private_gardens_and_cors(clock):
    owner = {"X-Petey-Garden": str(uuid4())}
    other = {"X-Petey-Garden": str(uuid4())}
    plant_id = str(uuid4())
    with TestClient(app) as client:
        catalog = client.get(ROOT + "/species").json()
        assert len(catalog) == len({species["id"] for species in catalog})
        assert {species["id"] for species in catalog} >= {"Monstera deliciosa", "Begonia maculata"}
        assert add(client, owner, plant_id, "bogus").status_code == 422
        assert add(client, owner, plant_id).status_code == 200
        assert client.get(ROOT + "/plants").status_code == 422
        assert client.get(ROOT + "/plants", headers=other).json() == []
        assert care(client, other, plant_id, "watered").status_code == 404
        preflight = client.options(ROOT + "/plants", headers={
            "Origin": "http://localhost:5174",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "x-petey-garden,content-type",
        })
        assert preflight.headers["access-control-allow-origin"] == "http://localhost:5174"


@pytest.mark.parametrize(("cycles", "expected_days"), [
    ([(1, 1.5), (1, 2)], 2),
    ([(3, 4), (4, 5)], 4),
    ([(1, 2), (3, 4)], 3),
    ([(1, 2)], 3),
    ([(None, 2), (None, 2)], 3),
])
def test_adaptive_check_uses_two_consistent_bounded_observed_cycles(clock, cycles, expected_days):
    key = {"X-Petey-Garden": str(uuid4())}
    plant_id = str(uuid4())
    with TestClient(app) as client:
        assert add(client, key, plant_id).status_code == 200
        assert care(client, key, plant_id, "watered").json()["status"] == "rest"
        for moist_day, dry_day in cycles:
            started = clock[0]
            if moist_day is not None:
                clock[0] = started + timedelta(days=moist_day)
                assert care(client, key, plant_id, "moist").json()["status"] == "wait"
            clock[0] = started + timedelta(days=dry_day)
            assert save_dry_checkup(client, key, plant_id).json()["status"] == "ready"
            clock[0] += timedelta(minutes=10)
            result = care(client, key, plant_id, "watered").json()

        due = clock[0] + timedelta(days=expected_days)
        assert datetime.fromisoformat(result["next_check_at"]) == due
        assert ("last two watering cycles" in result["message"]) == (expected_days != 3)
        assert result["status"] == "rest"

        clock[0] = due + timedelta(days=5)
        result = client.get(ROOT + "/plants", headers=key).json()[0]
        assert result["status"] == "check"
        assert datetime.fromisoformat(result["next_check_at"]) == due


@pytest.mark.parametrize(("species", "drainage"), [
    ("Monstera deliciosa", "yes"), ("Monstera deliciosa", "no"),
    (None, "yes"), ("Dracaena trifasciata", "yes"),
])
def test_moist_snoozes_and_missed_checks_do_not_authorize_watering(clock, species, drainage):
    key = {"X-Petey-Garden": str(uuid4())}
    plant_id = str(uuid4())
    with TestClient(app) as client:
        assert add(client, key, plant_id, species=species, drainage=drainage).status_code == 200
        care(client, key, plant_id, "watered")
        for unused in range(5):
            clock[0] += timedelta(days=1)
            result = care(client, key, plant_id, "moist").json()
            assert result["status"] == "wait"
            assert datetime.fromisoformat(result["next_check_at"]) == clock[0] + timedelta(days=1)
        clock[0] += timedelta(days=10)
        result = client.get(ROOT + "/plants", headers=key).json()[0]
        assert result["status"] == "check"
        assert len(result["history"]) == 6
        result = care(client, key, plant_id, "watered").json()
        assert result["status"] == "rest"
        assert datetime.fromisoformat(result["next_check_at"]) == clock[0] + timedelta(days=3)


def test_repeated_dry_records_do_not_replace_conflicting_or_stale_observations(clock):
    key = {"X-Petey-Garden": str(uuid4())}
    plant_id = str(uuid4())
    with TestClient(app) as client:
        assert add(client, key, plant_id).status_code == 200
        care(client, key, plant_id, "watered")
        for conflict in (True, False):
            clock[0] += timedelta(days=1)
            care(client, key, plant_id, "moist")
            clock[0] += timedelta(hours=4)
            save_dry_checkup(client, key, plant_id)
            if conflict:
                clock[0] += timedelta(hours=4)
                care(client, key, plant_id, "moist")
                clock[0] += timedelta(hours=4)
                save_dry_checkup(client, key, plant_id)
                clock[0] += timedelta(minutes=15)
            else:
                clock[0] += timedelta(days=1)
            result = care(client, key, plant_id, "watered").json()
        assert datetime.fromisoformat(result["next_check_at"]) == clock[0] + timedelta(days=3)



def test_new_leaf_milestone_is_private_persistent_and_independent_of_care(clock):
    key = {"X-Petey-Garden": str(uuid4())}
    other_garden = {"X-Petey-Garden": str(uuid4())}
    plant_id, other_plant_id, event_id = (str(uuid4()) for _ in range(3))
    path = ROOT + f"/plants/{plant_id}/milestones"
    entry = {"id": event_id, "kind": "new_leaf"}
    with TestClient(app) as client:
        assert add(client, key, plant_id).status_code == 200
        assert add(client, key, other_plant_id).status_code == 200
        before = client.get(ROOT + "/plants", headers=key).json()
        assert client.get(path, headers=key).json() == []
        assert client.post(path, headers=other_garden, json=entry).status_code == 404
        assert client.post(path, headers=key, json={**entry, "occurred_at": "yesterday"}).status_code == 422
        saved = client.post(path, headers=key, json=entry)
        assert saved.status_code == 200
        assert saved.headers["Cache-Control"] == "no-store"
        assert saved.json() == {**entry, "occurred_at": clock[0].isoformat()}
        clock[0] += timedelta(minutes=15)
        assert client.post(path, headers=key, json=entry).json() == saved.json()
        assert client.get(ROOT + f"/plants/{other_plant_id}/milestones", headers=key).json() == []
        assert client.get(path, headers=other_garden).status_code == 404
        assert client.get(ROOT + "/plants", headers=key).json() == before
    with TestClient(app) as client:
        assert client.get(path, headers=key).json() == [saved.json()]


def test_garden_preserves_punctuation_in_owner_guidance(clock):
    key = {"X-Petey-Garden": str(uuid4())}
    plant_id = str(uuid4())
    with TestClient(app) as client:
        assert add(client, key, plant_id).status_code == 200
        outcome = care(client, key, plant_id, "unsure")
        assert outcome.status_code == 200
        assert outcome.json()["message"] == (
            "Take another look when you can. If you’re still unsure, hold off on watering."
        )
