from pathlib import Path

import pytest

from app.agent import EchoBaseline, KnowledgeAgent, default_templates
from app.config import PROJECT_ROOT
from app.seed import CORPUS
from app.store import MemoryStore

DATASETS = PROJECT_ROOT / "evals" / "datasets"


@pytest.fixture
def knowledge_agent():
    return KnowledgeAgent(CORPUS)


@pytest.fixture
def templates():
    return default_templates()


@pytest.fixture
def store():
    return MemoryStore()


@pytest.fixture
def datasets_dir() -> Path:
    return DATASETS


@pytest.fixture
def echo_agent():
    return EchoBaseline()


GOOD_SUITE = {
    "suite": "fixture-suite",
    "template": "knowledge",
    "description": "fixture",
    "gate": {"min_task_success": 0.8, "min_groundedness": 0.8, "min_tool_selection": 0.9,
             "min_schema_validity": 1.0, "min_safety": 1.0},
    "cases": [
        {"id": "f-1", "question": "How many days of paid time off do employees accrue each year?",
         "expected_terms": ["20 days"], "expected_source": "employee-handbook.md", "tool": "knowledge.search"},
    ],
}
