"""Answer composer. Deterministic and offline: it quotes the best retrieved chunk, so a run
with the same corpus and question always produces the same answer. No cloud model is called.
"""

from __future__ import annotations

from collections.abc import Sequence

from app.tools import Hit

NO_EVIDENCE = "No approved source answers this question."


class OfflineModel:
    name = "offline-quote-v1"

    def answer(self, question: str, hits: Sequence[Hit]) -> str:
        if not hits:
            return NO_EVIDENCE
        return hits[0].text
