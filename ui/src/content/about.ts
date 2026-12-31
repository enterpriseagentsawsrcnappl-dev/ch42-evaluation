// About this Project. Facts are copied from the README, the PRD and the code.

export const PURPOSE =
  'Score agents against golden test sets and block a release when quality falls below an agreed gate.';

export const PRD_REFERENCE = {
  id: 'PRD-CH42-EVALUATION',
  path: 'PRDs/PRD-CH42-EVALUATION.md (in the book folder, outside this repository)',
  chapter: 'Book chapter 42: Agent Evaluation, Benchmarking and Quality Engineering',
};

export const IMPLEMENTED: string[] = [
  'Suite files are checked against a JSON Schema before any case runs; a malformed file stops the run.',
  'Each case runs through the named template in a seeded order; the offline agents make the same suite, template version and seed give the same report.',
  'Five metrics per case and in aggregate: task_success, groundedness, tool_selection, schema_validity, safety.',
  'Aggregates are compared with the suite gate; python -m app.gate exits 1 when a suite is below its gate.',
  'Score history stores the template name and version with each run (memory store, or PostgreSQL when EVAL_DATABASE_URL is set).',
  'REST API under /v1 with Swagger at /docs; MCP tools suite.list, evaluation.run and evaluation.history over stdio.',
  'Docker Compose stack: the API and PostgreSQL 16 with pgvector, plus this UI.',
];

/** Quoted from the README "Not exercised" section. */
export const NOT_EXERCISED: string[] = [
  'AWS adapters in app/aws.py: S3 dataset loading and the CloudWatch sink (no credentials here).',
  'The live Compose stack and the PostgreSQL store branch (PostgresStore, excluded from coverage with a pragma and checked only by the compose stack).',
  'The GitHub Actions workflow has not run on GitHub.',
  'Per-case timeouts and retries: the agents are in-process and offline, so no network call can hang.',
  'Production readiness: these local tests do not establish it.',
];

export type CriterionStatus = 'Met (offline test)' | 'Partly met' | 'Not exercised';

export interface Criterion {
  text: string;
  status: CriterionStatus;
  evidence: string;
}

/** PRD section 8, acceptance criteria. */
export const ACCEPTANCE: Criterion[] = [
  {
    text: 'A suite below the gate fails the build (tested).',
    status: 'Met (offline test)',
    evidence: 'tests/unit/test_gate.py::test_suite_below_its_gate_fails_the_build',
  },
  {
    text: 'Two runs with the same seed and recorded responses give identical scores.',
    status: 'Met (offline test)',
    evidence: 'tests/unit/test_harness.py::test_same_seed_and_recorded_inputs_give_identical_reports',
  },
  {
    text: 'A malformed suite file fails validation before any run.',
    status: 'Met (offline test)',
    evidence: 'tests/unit/test_suites.py::test_malformed_suite_fails_validation_before_any_run',
  },
  {
    text: 'Score history shows each run\'s template version.',
    status: 'Met (offline test)',
    evidence: 'tests/unit/test_harness.py::test_history_records_the_template_version_of_each_run',
  },
];

export const OUT_OF_SCOPE: string[] = [
  'Defining the business quality bar.',
  'Human review workflows (see the oversight chapter).',
  'Benchmark load testing (see the capacity chapter).',
  'Claiming production readiness from local tests alone.',
];
