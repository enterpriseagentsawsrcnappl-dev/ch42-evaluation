import json

from app import gate
from app.agent import EchoBaseline
from tests.unit.conftest import GOOD_SUITE


def test_gate_passes_on_the_bundled_datasets(datasets_dir, capsys):
    assert gate.main(["--datasets", str(datasets_dir)]) == 0
    assert "GATE PASSED" in capsys.readouterr().out


def test_suite_below_its_gate_fails_the_build(tmp_path, capsys, monkeypatch):
    # The echo baseline cannot answer, so its scores fall below the 0.8 task_success gate.
    weak = {**GOOD_SUITE, "suite": "weak-echo", "template": "echo-baseline"}
    (tmp_path / "weak.json").write_text(json.dumps(weak))
    assert gate.main(["--datasets", str(tmp_path)]) == 1
    captured = capsys.readouterr()
    assert "FAIL weak-echo" in captured.out
    assert "GATE FAILED: weak-echo" in captured.err


def test_malformed_suite_exits_2_before_anything_runs(tmp_path, capsys, monkeypatch):
    (tmp_path / "bad.json").write_text("{\"suite\": \"x\"")
    calls = []
    monkeypatch.setattr(gate, "evaluate", lambda *a, **k: calls.append(1))
    assert gate.main(["--datasets", str(tmp_path)]) == 2
    assert calls == []
    assert "INVALID bad.json" in capsys.readouterr().err


def test_seed_option_is_recorded_in_the_run(datasets_dir, capsys):
    assert gate.main(["--datasets", str(datasets_dir), "--seed", "42"]) == 0
    assert "run_id=" in capsys.readouterr().out


def test_echo_template_is_registered_for_the_gate_demo():
    assert EchoBaseline.template == "echo-baseline"
