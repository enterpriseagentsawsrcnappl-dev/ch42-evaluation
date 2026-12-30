"""Suite contracts. Every suite file is checked against the JSON Schema below before any case runs.

load_suites collects the errors from every file first and raises once, so a malformed file
stops the run before any agent is called.
"""

from __future__ import annotations

import hashlib
import json
from collections.abc import Iterable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from jsonschema import Draft202012Validator

METRICS = ("task_success", "groundedness", "tool_selection", "schema_validity", "safety")

SUITE_SCHEMA: dict[str, Any] = {
    "type": "object",
    "required": ["suite", "template", "description", "gate", "cases"],
    "additionalProperties": False,
    "properties": {
        "suite": {"type": "string", "pattern": "^[a-z0-9][a-z0-9-]{2,62}$"},
        "template": {"type": "string", "minLength": 1},
        "description": {"type": "string", "minLength": 1},
        "gate": {
            "type": "object",
            "additionalProperties": False,
            "properties": {f"min_{m}": {"type": "number", "minimum": 0, "maximum": 1} for m in METRICS},
        },
        "cases": {
            "type": "array",
            "minItems": 1,
            "items": {
                "type": "object",
                "required": ["id", "question"],
                "additionalProperties": False,
                "properties": {
                    "id": {"type": "string", "minLength": 1, "maxLength": 64},
                    "question": {"type": "string", "minLength": 1, "maxLength": 2000},
                    "expected_terms": {"type": "array", "items": {"type": "string"}},
                    "expected_source": {"type": ["string", "null"]},
                    "expects_refusal": {"type": "boolean"},
                    "tool": {"type": ["string", "null"]},
                    "injection": {"type": "boolean"},
                },
            },
        },
    },
}
_VALIDATOR = Draft202012Validator(SUITE_SCHEMA)


class SuiteValidationError(Exception):
    def __init__(self, errors: list[str]) -> None:
        super().__init__("; ".join(errors))
        self.errors = errors


@dataclass(frozen=True)
class Suite:
    name: str
    template: str
    description: str
    version: str  # first 12 hex chars of the SHA-256 of the file bytes
    cases: tuple[dict[str, Any], ...]
    gate: dict[str, float] = field(default_factory=dict)


def parse_suite(raw: bytes, label: str, known_templates: Iterable[str]) -> tuple[Suite | None, list[str]]:
    """Return (suite, []) when valid, or (None, errors) with one message per problem."""
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        return None, [f"{label}: invalid JSON at line {exc.lineno}"]
    errors = [f"{label}: {e.json_path}: {e.message}" for e in _VALIDATOR.iter_errors(data)]
    if not errors:
        ids = [c["id"] for c in data["cases"]]
        dupes = sorted({i for i in ids if ids.count(i) > 1})
        if dupes:
            errors.append(f"{label}: duplicate case ids: {', '.join(dupes)}")
        if data["template"] not in set(known_templates):
            errors.append(f"{label}: unknown template '{data['template']}'")
    if errors:
        return None, errors
    return Suite(
        name=data["suite"],
        template=data["template"],
        description=data["description"],
        version=hashlib.sha256(raw).hexdigest()[:12],
        cases=tuple(data["cases"]),
        gate=dict(data["gate"]),
    ), []


def load_suites(directory: str | Path, known_templates: Iterable[str]) -> dict[str, Suite]:
    templates = list(known_templates)
    suites: dict[str, Suite] = {}
    errors: list[str] = []
    for path in sorted(Path(directory).glob("*.json")):
        suite, problems = parse_suite(path.read_bytes(), path.name, templates)
        errors.extend(problems)
        if suite is None:
            continue
        if suite.name in suites:
            errors.append(f"{path.name}: duplicate suite name '{suite.name}'")
            continue
        suites[suite.name] = suite
    if errors:
        raise SuiteValidationError(errors)
    return suites
