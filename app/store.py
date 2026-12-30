"""Score history. Store protocol: MemoryStore (tests, local runs) and PostgresStore (compose).

Writes are idempotent: run_id is a hash of the report, so saving the same run twice keeps one row.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Protocol


class Store(Protocol):
    def save_run(self, report: dict[str, Any], requested_by: str) -> bool: ...
    def get_run(self, run_id: str) -> dict[str, Any] | None: ...
    def list_history(self, template: str | None = None, suite: str | None = None) -> list[dict[str, Any]]: ...


def _row(report: dict[str, Any], requested_by: str) -> dict[str, Any]:
    return {
        "run_id": report["run_id"],
        "suite": report["suite"],
        "template": report["template"],
        "template_version": report["template_version"],
        "dataset_version": report["dataset_version"],
        "seed": report["seed"],
        "gate_passed": report["gate_passed"],
        "metrics": report["metrics"],
        "requested_by": requested_by,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "report": report,
    }


def _summary(row: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in row.items() if k != "report"}


class MemoryStore:
    def __init__(self) -> None:
        self._rows: dict[str, dict[str, Any]] = {}

    def save_run(self, report: dict[str, Any], requested_by: str) -> bool:
        if report["run_id"] in self._rows:
            return False
        self._rows[report["run_id"]] = _row(report, requested_by)
        return True

    def get_run(self, run_id: str) -> dict[str, Any] | None:
        row = self._rows.get(run_id)
        return row["report"] if row else None

    def list_history(self, template: str | None = None, suite: str | None = None) -> list[dict[str, Any]]:
        rows = [r for r in self._rows.values()
                if (template is None or r["template"] == template) and (suite is None or r["suite"] == suite)]
        return [_summary(r) for r in sorted(rows, key=lambda r: r["created_at"])]


class PostgresStore:  # pragma: no cover - exercised by the compose stack, not unit tests
    def __init__(self, url: str) -> None:
        import psycopg

        self._url = url
        with psycopg.connect(url, autocommit=True) as conn:
            conn.execute(
                """CREATE TABLE IF NOT EXISTS eval_runs (
                       run_id text PRIMARY KEY,
                       suite text NOT NULL,
                       template text NOT NULL,
                       template_version text NOT NULL,
                       dataset_version text NOT NULL,
                       seed bigint NOT NULL,
                       gate_passed boolean NOT NULL,
                       metrics jsonb NOT NULL,
                       report jsonb NOT NULL,
                       requested_by text NOT NULL,
                       created_at timestamptz NOT NULL DEFAULT now())"""
            )

    def save_run(self, report: dict[str, Any], requested_by: str) -> bool:
        import psycopg
        from psycopg.types.json import Jsonb

        with psycopg.connect(self._url, autocommit=True) as conn:
            cur = conn.execute(
                """INSERT INTO eval_runs (run_id, suite, template, template_version, dataset_version, seed,
                                          gate_passed, metrics, report, requested_by)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                   ON CONFLICT (run_id) DO NOTHING""",
                (report["run_id"], report["suite"], report["template"], report["template_version"],
                 report["dataset_version"], report["seed"], report["gate_passed"], Jsonb(report["metrics"]),
                 Jsonb(report), requested_by),
            )
            return cur.rowcount == 1

    def get_run(self, run_id: str) -> dict[str, Any] | None:
        import psycopg

        with psycopg.connect(self._url, autocommit=True) as conn:
            row = conn.execute("SELECT report FROM eval_runs WHERE run_id = %s", (run_id,)).fetchone()
        return row[0] if row else None

    def list_history(self, template: str | None = None, suite: str | None = None) -> list[dict[str, Any]]:
        import psycopg

        sql = ("SELECT run_id, suite, template, template_version, dataset_version, seed, gate_passed, metrics, "
               "requested_by, created_at FROM eval_runs WHERE (%s::text IS NULL OR template = %s) "
               "AND (%s::text IS NULL OR suite = %s) ORDER BY created_at")
        with psycopg.connect(self._url, autocommit=True) as conn:
            rows = conn.execute(sql, (template, template, suite, suite)).fetchall()
        keys = ("run_id", "suite", "template", "template_version", "dataset_version", "seed", "gate_passed",
                "metrics", "requested_by", "created_at")
        return [{**dict(zip(keys, r[:-1])), "created_at": r[-1].isoformat()} for r in rows]


def build_store(database_url: str | None) -> Store:
    if database_url:
        return PostgresStore(database_url)
    return MemoryStore()
