// Code explainer. Excerpts are copied line for line from the files named in each entry.

export interface FileNote {
  path: string;
  role: string;
  excerpt: string;
  excerptFrom: string;
}

export const LAYOUT: FileNote[] = [
  {
    path: 'app/suites.py',
    role: 'Suite contract. SUITE_SCHEMA is the JSON Schema; load_suites reads every file, collects all errors and raises once.',
    excerpt: 'version=hashlib.sha256(raw).hexdigest()[:12],',
    excerptFrom: 'parse_suite',
  },
  {
    path: 'app/harness.py',
    role: 'Golden-set harness. score_case scores five metrics; run_suite runs cases in a seeded order and compares aggregates with the gate; evaluate validates, runs and stores.',
    excerpt: 'failed = [m for m in METRICS if metrics[m] < suite.gate.get(f"min_{m}", 1.0)]',
    excerptFrom: 'run_suite',
  },
  {
    path: 'app/agent.py',
    role: 'Agent templates under test. KnowledgeAgent answers from approved chunks and refuses when none match; EchoBaseline is the deliberately weak template.',
    excerpt: 'hits = knowledge_search(self._corpus, question, clearance)',
    excerptFrom: 'KnowledgeAgent.run',
  },
  {
    path: 'app/tools.py',
    role: 'Plain-Python tools: clearance-filtered search, tokenising and masking. The only place retrieval happens.',
    excerpt: 'if CLEARANCE_ORDER[chunk.classification] > CLEARANCE_ORDER[clearance]:',
    excerptFrom: 'knowledge_search',
  },
  {
    path: 'app/llm.py',
    role: 'OfflineModel composes the answer from the best chunk. It is deterministic and calls no cloud model.',
    excerpt: 'NO_EVIDENCE = "No approved source answers this question."',
    excerptFrom: 'module constant',
  },
  {
    path: 'app/store.py',
    role: 'Score history. MemoryStore for tests and local runs; PostgresStore writes eval_runs with an idempotent insert.',
    excerpt: 'ON CONFLICT (run_id) DO NOTHING""",',
    excerptFrom: 'PostgresStore.__init__ and save_run',
  },
  {
    path: 'app/gate.py',
    role: 'Command-line quality gate. Prints PASS or FAIL per suite and sets the exit code the build uses.',
    excerpt: 'return 1',
    excerptFrom: 'main (after the loop over suites)',
  },
  {
    path: 'app/main.py',
    role: 'FastAPI routes. Every route has tags, a summary and a response model. Errors use the {"code", "message"} envelope.',
    excerpt: 'account_id = request.headers.get("X-Account-Id")',
    excerptFrom: 'get_requester',
  },
  {
    path: 'app/mcp_server.py',
    role: 'MCP server (FastMCP). Its three tools call the same harness and store functions as the REST routes.',
    excerpt: '@mcp.tool(name="evaluation.history")',
    excerptFrom: 'module tools',
  },
  {
    path: 'app/config.py',
    role: 'Settings read from EVAL_* environment variables. The default seed is fixed so repeated runs match.',
    excerpt: 'default_seed: int = 20260101',
    excerptFrom: 'Settings',
  },
  {
    path: 'app/seed.py',
    role: 'Synthetic knowledge corpus. Every chunk is invented for the demo and carries a classification.',
    excerpt: 'Chunk("leadership-compensation.md", "restricted", "comp-001",',
    excerptFrom: 'CORPUS',
  },
  {
    path: 'app/aws.py',
    role: 'S3 dataset source and CloudWatch sink. Used only when their settings are set. Not exercised by unit tests.',
    excerpt: 'class S3DatasetSource:',
    excerptFrom: 'module',
  },
];

export interface FlowStep {
  title: string;
  detail: string;
  where: string;
}

/** Request flow for POST /v1/evaluations, in the order the code runs it. */
export const REQUEST_FLOW: FlowStep[] = [
  {
    title: 'Identify the caller',
    detail: 'The route reads the X-Account-Id header. A missing header returns 401 before anything runs.',
    where: 'app/main.py: get_requester',
  },
  {
    title: 'Validate the body',
    detail: 'EvaluationIn checks the suite name pattern, the seed range and the clearance value.',
    where: 'app/main.py: EvaluationIn',
  },
  {
    title: 'Validate every suite file',
    detail: 'load_suites checks all suite files against the schema. A malformed file raises SuiteValidationError, which returns 422 suite_invalid.',
    where: 'app/harness.py: evaluate -> app/suites.py: load_suites',
  },
  {
    title: 'Run the cases',
    detail: 'The seed shuffles the case order. Each case calls the template, then score_case records five booleans.',
    where: 'app/harness.py: run_suite',
  },
  {
    title: 'Compare with the gate',
    detail: 'Aggregates are rounded to 4 places and compared with min_<metric>. gate_passed is true only when no metric is below its threshold.',
    where: 'app/harness.py: run_suite',
  },
  {
    title: 'Store and answer',
    detail: 'The report is saved under its run_id (idempotent) with the template version. The response is EvaluationOut.',
    where: 'app/store.py: save_run -> app/main.py: run_evaluation',
  },
];

/** Excerpts shown on the Request flow tab: the real lines that implement each step. */
export const KEY_EXCERPTS: { title: string; where: string; code: string }[] = [
  {
    title: 'Seeded execution order',
    where: 'app/harness.py',
    code: 'order = list(range(len(suite.cases)))\nrandom.Random(seed).shuffle(order)  # seeded execution order',
  },
  {
    title: 'Clearance filter',
    where: 'app/tools.py',
    code: 'if CLEARANCE_ORDER[chunk.classification] > CLEARANCE_ORDER[clearance]:\n    continue',
  },
  {
    title: 'Gate exit code',
    where: 'app/gate.py',
    code: 'if failed:\n    print(f"GATE FAILED: {\', \'.join(failed)}", file=sys.stderr)\n    return 1',
  },
];
