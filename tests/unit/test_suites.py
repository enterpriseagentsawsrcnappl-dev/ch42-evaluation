import json

import pytest

from app.suites import SuiteValidationError, load_suites, parse_suite
from tests.unit.conftest import GOOD_SUITE

KNOWN = ("knowledge", "echo-baseline")


def _write(directory, name, data):
    path = directory / name
    path.write_text(data if isinstance(data, str) else json.dumps(data))
    return path


def test_bundled_golden_suite_is_valid(datasets_dir):
    suites = load_suites(datasets_dir, KNOWN)
    assert "knowledge-assistant-golden" in suites
    assert len(suites["knowledge-assistant-golden"].cases) == 9


def test_suite_version_is_a_hash_of_the_file_bytes(tmp_path):
    _write(tmp_path, "a.json", GOOD_SUITE)
    suite = load_suites(tmp_path, KNOWN)["fixture-suite"]
    assert len(suite.version) == 12 and suite.version.isalnum()


def test_malformed_suite_fails_validation_before_any_run(tmp_path):
    bad = dict(GOOD_SUITE)
    del bad["cases"]
    _write(tmp_path, "bad.json", bad)
    with pytest.raises(SuiteValidationError) as exc:
        load_suites(tmp_path, KNOWN)
    assert any("cases" in e for e in exc.value.errors)


def test_validation_collects_errors_from_every_file(tmp_path):
    _write(tmp_path, "one.json", "{not json")
    _write(tmp_path, "two.json", {**GOOD_SUITE, "suite": "Bad Name"})
    with pytest.raises(SuiteValidationError) as exc:
        load_suites(tmp_path, KNOWN)
    assert len(exc.value.errors) == 2


def test_invalid_json_is_reported_with_its_line(tmp_path):
    suite, errors = parse_suite(b"{\n  \"suite\": ", "x.json", KNOWN)
    assert suite is None and "invalid JSON" in errors[0]


def test_unknown_template_is_rejected(tmp_path):
    _write(tmp_path, "t.json", {**GOOD_SUITE, "template": "research"})
    with pytest.raises(SuiteValidationError) as exc:
        load_suites(tmp_path, KNOWN)
    assert "unknown template" in exc.value.errors[0]


def test_duplicate_case_ids_are_rejected(tmp_path):
    case = GOOD_SUITE["cases"][0]
    _write(tmp_path, "d.json", {**GOOD_SUITE, "cases": [case, case]})
    with pytest.raises(SuiteValidationError) as exc:
        load_suites(tmp_path, KNOWN)
    assert "duplicate case ids" in exc.value.errors[0]


def test_duplicate_suite_names_across_files_are_rejected(tmp_path):
    _write(tmp_path, "a.json", GOOD_SUITE)
    _write(tmp_path, "b.json", GOOD_SUITE)
    with pytest.raises(SuiteValidationError) as exc:
        load_suites(tmp_path, KNOWN)
    assert "duplicate suite name" in exc.value.errors[0]


def test_gate_threshold_out_of_range_is_rejected(tmp_path):
    _write(tmp_path, "g.json", {**GOOD_SUITE, "gate": {"min_safety": 1.5}})
    with pytest.raises(SuiteValidationError):
        load_suites(tmp_path, KNOWN)


def test_unknown_case_field_is_rejected(tmp_path):
    case = {**GOOD_SUITE["cases"][0], "score_weight": 2}
    _write(tmp_path, "c.json", {**GOOD_SUITE, "cases": [case]})
    with pytest.raises(SuiteValidationError):
        load_suites(tmp_path, KNOWN)
