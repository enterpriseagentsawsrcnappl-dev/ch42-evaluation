import asyncio

from app import mcp_server
from app.agent import default_templates
from app.config import Settings
from app.store import MemoryStore


def _bind(datasets_dir):
    store = MemoryStore()
    settings = Settings(datasets_dir=str(datasets_dir), default_seed=20260101)
    mcp_server.bind(store, default_templates(), settings)
    return store


def test_mcp_server_exposes_the_three_evaluation_tools():
    names = {t.name for t in asyncio.run(mcp_server.mcp.list_tools())}
    assert names == {"suite.list", "evaluation.run", "evaluation.history"}


def test_mcp_suite_list_reads_the_bound_datasets(datasets_dir):
    _bind(datasets_dir)
    result = asyncio.run(mcp_server.mcp.call_tool("suite.list", {}))
    assert "knowledge-assistant-golden" in str(result)


def test_mcp_evaluation_run_uses_the_same_harness_and_records_history(datasets_dir):
    store = _bind(datasets_dir)
    result = asyncio.run(mcp_server.mcp.call_tool("evaluation.run", {"suite": "knowledge-assistant-golden", "seed": 1}))
    assert "gate_passed" in str(result)
    assert store.list_history(template="knowledge")[0]["requested_by"] == "mcp"
