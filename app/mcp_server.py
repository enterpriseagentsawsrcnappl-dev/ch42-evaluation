"""MCP server exposing the evaluation tools (Model Context Protocol, official Python SDK / FastMCP).

Run over stdio for an MCP client:  python -m app.mcp_server
The tools call the same harness functions as the REST routes.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

from mcp.server.fastmcp import FastMCP

from app.agent import AgentTemplate, default_templates
from app.config import Settings, get_settings
from app.gate import resolve_datasets
from app.harness import evaluate
from app.store import Store, build_store
from app.suites import load_suites

mcp = FastMCP("agent-evaluation")
_bound: dict[str, Any] = {}


def bind(store: Store, templates: Mapping[str, AgentTemplate], settings: Settings) -> None:
    _bound.update(store=store, templates=templates, settings=settings)


def _ctx() -> tuple[Store, Mapping[str, AgentTemplate], Settings]:
    if not _bound:
        settings = get_settings()
        bind(build_store(settings.database_url), default_templates(), settings)
    return _bound["store"], _bound["templates"], _bound["settings"]


@mcp.tool(name="suite.list")
def suite_list() -> list[dict[str, Any]]:
    """Valid evaluation suites: name, template, dataset version, case count and gate thresholds."""
    _store, templates, settings = _ctx()
    suites = load_suites(resolve_datasets(settings), templates.keys())
    return [{"name": s.name, "template": s.template, "dataset_version": s.version,
             "case_count": len(s.cases), "gate": s.gate} for s in suites.values()]


@mcp.tool(name="evaluation.run")
def evaluation_run(suite: str, seed: int | None = None) -> dict[str, Any]:
    """Run a suite against its agent template with a fixed seed. Returns the metrics and gate result."""
    store, templates, settings = _ctx()
    report = evaluate(suite, datasets_dir=resolve_datasets(settings), templates=templates,
                      seed=seed if seed is not None else settings.default_seed, clearance=settings.clearance,
                      store=store, requested_by="mcp")
    return {k: report[k] for k in ("run_id", "suite", "template", "template_version", "metrics",
                                   "failed_metrics", "gate_passed", "cases_passed", "cases_total")}


@mcp.tool(name="evaluation.history")
def evaluation_history(template: str | None = None) -> list[dict[str, Any]]:
    """Score history, optionally for one template. Each row carries the template version."""
    store, _templates, _settings = _ctx()
    return store.list_history(template=template)


if __name__ == "__main__":
    mcp.run()
