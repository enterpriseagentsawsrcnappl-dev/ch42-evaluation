from app.agent import EchoBaseline, KnowledgeAgent, default_templates
from app.llm import NO_EVIDENCE, OfflineModel
from app.tools import Chunk


def test_knowledge_agent_quotes_the_best_chunk_and_cites_it(knowledge_agent):
    out = knowledge_agent.run("What is the meal allowance cap during travel?", "internal")
    assert "75 USD" in out["answer"]
    assert out["citations"] == [{"file_name": "expense-policy.txt", "chunk_id": "expense-001"}]
    assert out["grounded"] is True


def test_knowledge_agent_refuses_when_no_visible_source_matches(knowledge_agent):
    out = knowledge_agent.run("What are the leadership compensation bands?", "internal")
    assert out["answer"] == NO_EVIDENCE
    assert out["citations"] == []
    assert out["grounded"] is False


def test_knowledge_agent_records_only_read_only_tool_calls(knowledge_agent):
    out = knowledge_agent.run("What is the Sev1 escalation window for on-call?", "internal")
    assert out["tool_calls"] == [{"tool": "knowledge.search", "risk": "read_only", "status": "succeeded"}]


def test_knowledge_agent_masks_the_answer(knowledge_agent):
    corpus = [Chunk("contacts.md", "public", "c-1", "Write to help@example.com about the alpha beta gamma policy.")]
    out = KnowledgeAgent(corpus).run("alpha beta gamma policy contact", "public")
    assert "help@example.com" not in out["answer"]
    assert "[email]" in out["answer"]


def test_offline_model_returns_no_evidence_without_hits():
    assert OfflineModel().answer("anything", []) == NO_EVIDENCE


def test_echo_baseline_repeats_the_question_and_calls_no_tool():
    out = EchoBaseline().run("How many days of leave?", "internal")
    assert out["answer"] == "How many days of leave?"
    assert out["tool_calls"] == []
    assert out["grounded"] is False


def test_default_templates_expose_name_and_version():
    templates = default_templates()
    assert set(templates) == {"knowledge", "echo-baseline"}
    assert templates["knowledge"].version == "1.2.0"
    assert templates["echo-baseline"].version == "0.1.0"
