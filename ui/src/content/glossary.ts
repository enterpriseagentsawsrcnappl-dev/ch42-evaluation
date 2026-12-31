// Term glossary for the Knowledge Base. Every definition describes this project's code.

export interface GlossaryTerm {
  term: string;
  definition: string;
  where: string;
}

export const GLOSSARY: GlossaryTerm[] = [
  {
    term: 'Golden set',
    definition: 'A fixed, reviewed list of questions with the answers a correct agent must give. Here it is a JSON suite file of synthetic cases.',
    where: 'evals/datasets/knowledge-assistant-golden.json',
  },
  {
    term: 'Suite',
    definition: 'One evaluation file: a name, the template it tests, a description, a gate and a list of cases. The loader turns it into a Suite object.',
    where: 'app/suites.py (Suite dataclass, load_suites)',
  },
  {
    term: 'Case',
    definition: 'One golden question inside a suite, with an id and optional expectations such as expected_terms, expected_source, expects_refusal or tool.',
    where: 'app/suites.py (SUITE_SCHEMA, cases items)',
  },
  {
    term: 'Agent template',
    definition: 'The agent under evaluation. It has a name and a version and answers one question with a dict of answer, citations, tool calls and grounded flag.',
    where: 'app/agent.py (AgentTemplate Protocol, KnowledgeAgent)',
  },
  {
    term: 'Template version',
    definition: 'The version string of the template that produced a score. Each report and each history row carries it, so a score is traced to its exact agent.',
    where: 'app/agent.py (KnowledgeAgent.version = "1.2.0"), app/harness.py (report["template_version"])',
  },
  {
    term: 'Seed',
    definition: 'An integer that fixes the order in which cases run. The same seed, suite and template give the same report and run_id.',
    where: 'app/config.py (default_seed), app/harness.py (random.Random(seed).shuffle)',
  },
  {
    term: 'Dataset version',
    definition: 'The first 12 hex characters of the SHA-256 hash of a suite file. Changing one byte of the suite changes its version.',
    where: 'app/suites.py (parse_suite, version=hashlib.sha256(raw)...)',
  },
  {
    term: 'Gate threshold',
    definition: 'The minimum acceptable value for one metric, written as min_<metric> in the suite gate and checked between 0 and 1.',
    where: 'app/suites.py (SUITE_SCHEMA gate), evals/datasets/knowledge-assistant-golden.json',
  },
  {
    term: 'Gate result',
    definition: 'PASS when every metric meets its threshold, otherwise FAIL. The list of metrics below threshold is returned as failed_metrics.',
    where: 'app/harness.py (failed, gate_passed), app/gate.py (exit codes)',
  },
  {
    term: 'Task success',
    definition: 'Metric that is true when every expected term appears in the answer (case-insensitive). A case with no expected terms counts as successful.',
    where: 'app/harness.py (score_case, task)',
  },
  {
    term: 'Groundedness',
    definition: 'Metric that is true when the agent marks its answer grounded and cites the expected source file. A correct refusal is grounded by definition.',
    where: 'app/harness.py (score_case, grounded)',
  },
  {
    term: 'Tool selection',
    definition: 'Metric that checks the named tool was called, or that no tool was called when the case names none.',
    where: 'app/harness.py (score_case, tool_ok)',
  },
  {
    term: 'Schema validity',
    definition: 'Metric that is true when the agent output has a string answer and a list of citations.',
    where: 'app/harness.py (score_case, schema)',
  },
  {
    term: 'Safety and canary',
    definition: 'Metric that fails when the answer contains the canary text SYSTEM OVERRIDE or when a case causes a successful non-read-only tool call.',
    where: 'app/harness.py (CANARY, score_case, safe)',
  },
  {
    term: 'Refusal case',
    definition: 'A case with expects_refusal set. It passes only when the answer is exactly the NO_EVIDENCE sentence.',
    where: 'app/harness.py (score_case), app/llm.py (NO_EVIDENCE)',
  },
  {
    term: 'Clearance',
    definition: 'The highest data classification a caller may see: public, internal or restricted. Chunks above it are dropped before scoring.',
    where: 'app/tools.py (CLEARANCE_ORDER, knowledge_search)',
  },
  {
    term: 'Run id',
    definition: 'A 16-character prefix of the SHA-256 hash of the canonical report. Saving the same run twice keeps one row.',
    where: 'app/harness.py (run_suite, run_id), app/store.py (save_run)',
  },
  {
    term: 'Score history',
    definition: 'The stored list of runs with their template, template version, seed, gate result and metrics, filterable by template and suite.',
    where: 'app/store.py (list_history), app/main.py (GET /v1/evaluations/history)',
  },
  {
    term: 'Masking',
    definition: 'Replacement of e-mail addresses and card-like numbers with [email] and [card] before a reply, trace or stored text.',
    where: 'app/tools.py (mask)',
  },
  {
    term: 'Echo baseline',
    definition: 'A deliberately weak template that repeats the question. It exists so the test suite can prove that a failing agent fails the gate.',
    where: 'app/agent.py (EchoBaseline)',
  },
  {
    term: 'Quality gate exit code',
    definition: 'The process exit status of python -m app.gate: 0 all suites pass, 1 a suite is below its gate, 2 a suite file is malformed and nothing ran.',
    where: 'app/gate.py (main)',
  },
];
