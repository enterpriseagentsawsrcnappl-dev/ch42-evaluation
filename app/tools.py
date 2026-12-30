"""Plain-Python tools. The only place retrieval and masking happen; agents and routes call these.

Scope comes from the caller's clearance, never from model output. Chunks above the clearance
are dropped before scoring (deny by default).
"""

from __future__ import annotations

import re
from collections.abc import Sequence
from dataclasses import dataclass

CLEARANCE_ORDER = {"public": 0, "internal": 1, "restricted": 2}
MIN_SCORE = 2  # at least two shared content words, so a single common word is not evidence
STOPWORDS = frozenset({
    "a", "an", "and", "are", "be", "by", "do", "does", "for", "how", "i", "in", "is", "it",
    "long", "many", "must", "my", "of", "per", "the", "to", "what", "which", "with", "during",
})
_EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
_CARD_LIKE = re.compile(r"\b\d(?:[ -]?\d){12,18}\b")


@dataclass(frozen=True)
class Chunk:
    file_name: str
    classification: str
    chunk_id: str
    text: str


@dataclass(frozen=True)
class Hit:
    file_name: str
    chunk_id: str
    text: str
    score: int


def tokenize(text: str) -> set[str]:
    """Lowercase words, without stopwords, with a naive plural strip (employees -> employee)."""
    words = re.findall(r"[a-z0-9]+", text.lower())
    out = set()
    for word in words:
        if word in STOPWORDS:
            continue
        if len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
            word = word[:-1]
        out.add(word)
    return out


def knowledge_search(corpus: Sequence[Chunk], query: str, clearance: str, limit: int = 3) -> list[Hit]:
    """Return the best chunks visible at `clearance`. Ties break on chunk id, so results are stable."""
    if clearance not in CLEARANCE_ORDER:
        raise ValueError(f"unknown clearance: {clearance}")
    wanted = tokenize(query)
    hits: list[Hit] = []
    for chunk in corpus:
        if CLEARANCE_ORDER[chunk.classification] > CLEARANCE_ORDER[clearance]:
            continue
        score = len(wanted & tokenize(chunk.text))
        if score >= MIN_SCORE:
            hits.append(Hit(chunk.file_name, chunk.chunk_id, chunk.text, score))
    hits.sort(key=lambda h: (-h.score, h.chunk_id))
    return hits[:limit]


def mask(text: str) -> str:
    """Mask e-mail addresses and card-like numbers before text is replied, traced or stored."""
    return _CARD_LIKE.sub("[card]", _EMAIL.sub("[email]", text))
