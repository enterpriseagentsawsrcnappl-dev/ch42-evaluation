import pytest
from fastapi.testclient import TestClient

from app import main
from app.agent import default_templates
from app.config import Settings
from app.store import MemoryStore

HEADERS = {"X-Account-Id": "acct-eval-team"}


@pytest.fixture
def client(datasets_dir, monkeypatch):
    settings = Settings(datasets_dir=str(datasets_dir), default_seed=20260101)
    store = MemoryStore()
    main._state.update(settings=settings, store=store, templates=default_templates())
    monkeypatch.setattr(main, "resolve_datasets", lambda _s: datasets_dir)
    return TestClient(main.app)


def test_health_endpoints(client):
    assert client.get("/health/live").json() == {"status": "ok"}
    assert client.get("/health/ready").json()["store"] == "memory"


def test_openapi_documents_every_route_with_tags_and_summaries(client):
    spec = client.get("/openapi.json").json()
    assert "/v1/evaluations" in spec["paths"]
    for path, methods in spec["paths"].items():
        for method, op in methods.items():
            assert op.get("tags"), f"{method} {path} has no tags"
            assert op.get("summary"), f"{method} {path} has no summary"


def test_swagger_ui_is_served(client):
    assert client.get("/docs").status_code == 200


def test_list_suites_returns_the_bundled_suite(client):
    body = client.get("/v1/suites").json()
    assert [s["name"] for s in body] == ["knowledge-assistant-golden"]
    assert body[0]["case_count"] == 9


def test_run_requires_the_account_header(client):
    r = client.post("/v1/evaluations", json={"suite": "knowledge-assistant-golden"})
    assert r.status_code == 401 and r.json()["code"] == "unauthenticated"


def test_run_returns_the_gate_result_and_template_version(client):
    r = client.post("/v1/evaluations", json={"suite": "knowledge-assistant-golden", "seed": 5}, headers=HEADERS)
    body = r.json()
    assert r.status_code == 200
    assert body["gate_passed"] is True
    assert body["template"] == "knowledge" and body["template_version"] == "1.2.0"
    assert body["seed"] == 5


def test_run_uses_the_default_seed_when_none_is_given(client):
    body = client.post("/v1/evaluations", json={"suite": "knowledge-assistant-golden"}, headers=HEADERS).json()
    assert body["seed"] == 20260101


def test_unknown_suite_is_404(client):
    r = client.post("/v1/evaluations", json={"suite": "no-such-suite"}, headers=HEADERS)
    assert r.status_code == 404 and r.json()["code"] == "not_found"


def test_bad_request_body_uses_the_error_envelope(client):
    r = client.post("/v1/evaluations", json={"suite": "knowledge-assistant-golden", "seed": -1}, headers=HEADERS)
    assert r.status_code == 422 and r.json()["code"] == "validation_error"


def test_history_and_run_detail_are_retrievable(client):
    run = client.post("/v1/evaluations", json={"suite": "knowledge-assistant-golden"}, headers=HEADERS).json()
    history = client.get("/v1/evaluations/history", params={"template": "knowledge"}).json()
    assert history[0]["run_id"] == run["run_id"]
    assert history[0]["template_version"] == "1.2.0"
    detail = client.get(f"/v1/evaluations/{run['run_id']}").json()
    assert len(detail["cases"]) == 9
    assert all("scores" in c for c in detail["cases"])


def test_missing_run_is_404(client):
    r = client.get("/v1/evaluations/0000000000000000")
    assert r.status_code == 404 and r.json()["code"] == "not_found"


def test_validate_endpoint_reports_schema_errors(client):
    ok = client.post("/v1/suites/validate", json={"suite": {"suite": "x-suite", "template": "knowledge",
                                                             "description": "d", "gate": {}, "cases": [
                                                                 {"id": "a", "question": "q"}]}})
    assert ok.json()["valid"] is True
    bad = client.post("/v1/suites/validate", json={"suite": {"suite": "x"}})
    assert bad.json()["valid"] is False and bad.json()["errors"]


def test_malformed_suite_on_disk_returns_422(client, datasets_dir, monkeypatch, tmp_path):
    (tmp_path / "broken.json").write_text("{")
    monkeypatch.setattr(main, "resolve_datasets", lambda _s: tmp_path)
    r = client.get("/v1/suites")
    assert r.status_code == 422 and r.json()["code"] == "suite_invalid"
