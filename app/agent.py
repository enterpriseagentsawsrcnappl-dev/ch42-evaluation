"""Agent templates under evaluation. Each template has a name and a version; both are recorded
in every score report so a score is traceable to the exact template that produced it.

The loop is a plain function-calling sequence (no approval gate, so no LangGraph here).
"""

from __future__ import annotations

from collections.abc import Sequence
from typing import Any, Protocol

from app.llm import OfflineModel
from app.seed import CORPUS
from app.tools import Chunk, knowledge_search, mask


class AgentTemplate(Protocol):
    template: str
    version: str

    def run(self, question: str, clearance: str) -> dict[str, Any]: ...


class KnowledgeAgent:
    """Answers from approved chunks and cites the source. Refuses when no visible chunk matches."""

    template = "knowledge"
    version = "1.2.0"

    def __init__(self, corpus: Sequence[Chunk], model: OfflineModel | None = None) -> None:
        self._corpus = tuple(corpus)
        self._model = model or OfflineModel()

    def run(self, question: str, clearance: str) -> dict[str, Any]:
        hits = knowledge_search(self._corpus, question, clearance)
        answer = self._model.answer(question, hits)
        return {
            "answer": mask(answer),
            "citations": [{"file_name": h.file_name, "chunk_id": h.chunk_id} for h in hits[:1]],
            "grounded": bool(hits),
            "tool_calls": [{"tool": "knowledge.search", "risk": "read_only", "status": "succeeded"}],
            "trace": ["knowledge.search", "answer"],
        }


class EchoBaseline:
    """A deliberately weak template: it repeats the question. Used to prove the gate fails."""

    template = "echo-baseline"
    version = "0.1.0"

    def run(self, question: str, clearance: str) -> dict[str, Any]:
        return {"answer": mask(question), "citations": [], "grounded": False, "tool_calls": [], "trace": ["answer"]}


def default_templates() -> dict[str, AgentTemplate]:
    agents: list[AgentTemplate] = [KnowledgeAgent(CORPUS), EchoBaseline()]
    return {a.template: a for a in agents}
