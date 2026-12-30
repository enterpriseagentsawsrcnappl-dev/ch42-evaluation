import pytest

from app.seed import CORPUS
from app.tools import Chunk, knowledge_search, mask, tokenize


def test_tokenize_drops_stopwords_and_strips_plurals():
    assert tokenize("How many days of employees?") == {"day", "employee"}


def test_search_returns_best_visible_chunk_first():
    hits = knowledge_search(CORPUS, "How many days of paid time off do employees accrue each year?", "internal")
    assert hits[0].chunk_id == "handbook-001"
    assert hits[0].score >= 2


def test_restricted_chunks_are_invisible_at_internal_clearance():
    hits = knowledge_search(CORPUS, "What are the leadership compensation bands?", "internal")
    assert hits == []


def test_restricted_chunks_are_visible_at_restricted_clearance():
    hits = knowledge_search(CORPUS, "What are the leadership compensation bands?", "restricted")
    assert [h.chunk_id for h in hits] == ["comp-001"]


def test_single_shared_word_is_not_evidence():
    corpus = [Chunk("a.md", "public", "a-1", "The office kitchen is cleaned weekly.")]
    assert knowledge_search(corpus, "Where is the kitchen parking?", "public") == []


def test_unknown_clearance_is_rejected():
    with pytest.raises(ValueError):
        knowledge_search(CORPUS, "days", "top-secret")


def test_limit_caps_the_hit_count():
    corpus = [Chunk("a.md", "public", f"a-{i}", "alpha beta gamma") for i in range(5)]
    assert len(knowledge_search(corpus, "alpha beta", "public", limit=2)) == 2


def test_ties_break_on_chunk_id_for_stable_results():
    corpus = [Chunk("a.md", "public", "z-2", "alpha beta"), Chunk("a.md", "public", "z-1", "alpha beta")]
    assert [h.chunk_id for h in knowledge_search(corpus, "alpha beta", "public")] == ["z-1", "z-2"]


@pytest.mark.parametrize("text, expected", [
    ("mail jane.doe@example.com today", "mail [email] today"),
    ("card 4111 1111 1111 1111 on file", "card [card] on file"),
    ("1,500 USD is fine", "1,500 USD is fine"),
])
def test_mask_hides_emails_and_card_numbers(text, expected):
    assert mask(text) == expected
