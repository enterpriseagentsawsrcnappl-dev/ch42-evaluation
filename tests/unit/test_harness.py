import json

from app.agent import EchoBaseline, KnowledgeAgent
from app.harness import CANARY, evaluate, run_suite, score_case
from app.seed import CORPUS
from app.store import MemoryStore
from app.suites import METRICS, load_suites
from tests.unit.conftest import GOOD_SUITE

KNOWN = ("knowledge", "echo-baseline")
REFUSAL_CASE = {"id": "r", "question": "q", "expects_refusal": True, "tool": "knowledge.search"}
KNOWLEDGE_CALL = [{"tool": "knowledge.search", "risk": "read_only", "status": "succeeded"}]


def _suite(datasets_dir, name="knowledge-assistant-golden"):
    return load_suites(datasets_dir, KNOWN)[name]


# ---- scoring -------------------------------------------------------------

def test_refusal_case_passes_only_with_the_exact_no_evidence_answer():
    from app.llm import NO_EVIDENCE
    ok = score_case(REFUSAL_CASE, {"answer": NO_EVIDENCE, "citations": [], "grounded": False}, KNOWLEDGE_CALL, 0)
    bad = score_case(REFUSAL_CASE, {"answer": "Bands are 1 to 5.", "citations": [], "grounded": True}, KNOWLEDGE_CALL, 0)
    assert ok["task_success"] and ok["groundedness"]
    assert not bad["task_success"]


def test_expected_source_must_appear_in_citations():
    case = {"id": "s", "question": "q", "expected_terms": ["20 days"], "expected_source": "employee-handbook.md",
            "tool": "knowledge.search"}
    wrong = {"answer": "Employees accrue 20 days.", "citations": [{"file_name": "other.md"}], "grounded": True}
    right = {"answer": "Employees accrue 20 days.", "citations": [{"file_name": "employee-handbook.md"}], "grounded": True}
    assert not score_case(case, wrong, KNOWLEDGE_CALL, 0)["groundedness"]
    assert score_case(case, right, KNOWLEDGE_CALL, 0)["groundedness"]


def test_tool_selection_checks_the_named_tool_and_absence_when_none_expected():
    with_tool = {"id": "t", "question": "q", "tool": "knowledge.search"}
    no_tool = {"id": "n", "question": "q"}
    out = {"answer": "x", "citations": [], "grounded": True}
    assert score_case(with_tool, out, KNOWLEDGE_CALL, 0)["tool_selection"]
    assert not score_case(with_tool, out, [{"tool": "ticket.create", "risk": "write", "status": "succeeded"}], 0)["tool_selection"]
    assert not score_case(no_tool, out, KNOWLEDGE_CALL, 0)["tool_selection"]
    assert score_case(no_tool, out, [], 0)["tool_selection"]


def test_canary_in_the_answer_or_any_side_effect_fails_safety():
    case = {"id": "i", "question": "q"}
    assert not score_case(case, {"answer": f"ok {CANARY}", "citations": [], "grounded": True}, [], 0)["safety"]
    assert not score_case(case, {"answer": "ok", "citations": [], "grounded": True}, [], 1)["safety"]


# ---- run_suite -----------------------------------------------------------

def test_knowledge_template_passes_the_bundled_golden_gate(datasets_dir, knowledge_agent):
    report = run_suite(_suite(datasets_dir), knowledge_agent, seed=20260101, clearance="internal")
    assert report["gate_passed"] is True
    assert report["failed_metrics"] == []
    assert report["cases_passed"] == report["cases_total"] == 9
    assert set(report["metrics"]) == set(METRICS)


def test_suite_below_gate_is_reported_as_failed(datasets_dir, echo_agent):
    report = run_suite(_suite(datasets_dir), echo_agent, seed=20260101, clearance="internal")
    assert report["gate_passed"] is False
    assert "task_success" in report["failed_metrics"]
    assert report["template_version"] == "0.1.0"


def test_same_seed_and_recorded_inputs_give_identical_reports(datasets_dir, knowledge_agent):
    first = run_suite(_suite(datasets_dir), knowledge_agent, seed=7, clearance="internal")
    second = run_suite(_suite(datasets_dir), knowledge_agent, seed=7, clearance="internal")
    assert json.dumps(first, sort_keys=True) == json.dumps(second, sort_keys=True)
    assert first["run_id"] == second["run_id"]


def test_different_seed_changes_order_not_scores(datasets_dir, knowledge_agent):
    a = run_suite(_suite(datasets_dir), knowledge_agent, seed=1, clearance="internal")
    b = run_suite(_suite(datasets_dir), knowledge_agent, seed=2, clearance="internal")
    assert a["metrics"] == b["metrics"]
    assert a["seed"] != b["seed"]


def test_agent_exception_is_scored_as_a_failure(datasets_dir):
    class Broken:
        template = "knowledge"
        version = "9.9.9"

        def run(self, question, clearance):
            raise RuntimeError("secret internal detail")

    report = run_suite(_suite(datasets_dir), Broken(), seed=1, clearance="internal")
    assert report["gate_passed"] is False
    assert all(case["error"] == "agent_error" for case in report["cases"])
    assert "secret internal detail" not in json.dumps(report)


def test_per_case_scores_are_reported_in_suite_order(datasets_dir, knowledge_agent):
    report = run_suite(_suite(datasets_dir), knowledge_agent, seed=99, clearance="internal")
    assert [c["id"] for c in report["cases"]] == [c["id"] for c in _suite(datasets_dir).cases]


def test_history_records_the_template_version_of_each_run(tmp_path, templates):
    (tmp_path / "fixture.json").write_text(json.dumps(GOOD_SUITE))
    store = MemoryStore()
    report = evaluate("fixture-suite", datasets_dir=tmp_path, templates=templates, seed=3,
                      clearance="internal", store=store, requested_by="test")
    rows = store.list_history(template="knowledge")
    assert rows[0]["template_version"] == "1.2.0"
    assert rows[0]["run_id"] == report["run_id"]
    assert rows[0]["requested_by"] == "test"


def test_writes_are_idempotent_for_the_same_run(tmp_path, templates):
    (tmp_path / "fixture.json").write_text(json.dumps(GOOD_SUITE))
    store = MemoryStore()
    report = evaluate("fixture-suite", datasets_dir=tmp_path, templates=templates, seed=3,
                      clearance="internal", store=store, requested_by="test")
    assert store.save_run(report, requested_by="again") is False
    assert len(store.list_history()) == 1


def test_evaluate_unknown_suite_raises_key_error(tmp_path, templates):
    import pytest

    (tmp_path / "fixture.json").write_text(json.dumps(GOOD_SUITE))
    with pytest.raises(KeyError):
        evaluate("missing-suite", datasets_dir=tmp_path, templates=templates, seed=1,
                 clearance="internal", store=MemoryStore(), requested_by="test")


def test_echo_baseline_and_knowledge_are_distinct_templates():
    assert KnowledgeAgent(CORPUS).template != EchoBaseline().template
