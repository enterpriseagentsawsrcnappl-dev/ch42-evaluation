# ch42-evaluation: Golden-set agent evaluation and quality gate

Book chapter 42, Agent Evaluation, Benchmarking and Quality Engineering.

The service validates golden evaluation suites, runs an agent template against each case with a
fixed seed, scores five metrics per case and in aggregate, and reports whether the release gate
passes. `python -m app.gate` exits 1 when any suite is below its gate, so the build fails.

PRD: [PRD-CH42-EVALUATION](../../PRDs/PRD-CH42-EVALUATION.md)

Ports: API `19042`, PostgreSQL (pgvector) `25042`.

## How it works

1. Every suite file in `evals/datasets/` is checked against a JSON Schema. A malformed file stops
   the run before any agent is called.
2. Each case runs through the named template in a seeded order. The agents are offline and pure,
   so the same suite, template version and seed give the same report and `run_id`.
3. Five metrics are scored per case: `task_success`, `groundedness`, `tool_selection`,
   `schema_validity`, `safety`. Aggregates are compared with the suite's `gate` thresholds.
4. The report is stored with the template name and version, so history shows which version
   produced each score.

## Architecture and flow

Mermaid diagrams are in [`docs/architecture.md`](docs/architecture.md),
[`docs/request-flow.md`](docs/request-flow.md) and [`docs/agentic-flow.md`](docs/agentic-flow.md).
They are not rendered here; syntax was checked by eye.

## Run the unit tests (no Docker, no AWS)

```bash
pip install ".[test]"
pytest -q tests/unit --cov=app --cov-report=term
```

Result measured on this project: **63 tests, all passing; 97% line coverage of `app/`**
(`app/aws.py` is omitted by configuration, as it needs AWS credentials).

## Run the stack with Docker Compose

```bash
docker compose up --build            # API on http://localhost:19042/docs, UI on http://localhost:18042
docker compose --profile gate run --rm gate   # quality gate, exit 1 below threshold
```

## UI

Open http://localhost:18042 after `docker compose up --build`. The UI lives in `ui/` (Vite, React 18,
TypeScript). It listens on port **18042**, and its dev and preview servers proxy `/v1`, `/health`,
`/openapi.json` and `/docs` to the API (port 19042 on the host; `api:8000` inside compose).

Left menu, in order:

- **Overview**: the evaluation pipeline as an animated diagram, status cards, and a form that runs a
  suite with a seed. The result shows PASS or FAIL for the gate, each metric against its threshold,
  and the score history.
- **API reference**: every operation from `/openapi.json` (method, path, summary, tags, models,
  status codes), with a link to Swagger at `/docs`.
- **Knowledge Base**: Term glossary, About this Project (PRD acceptance criteria and the README's
  "Not exercised" list), Tools & Frameworks (versions from the project files), and Code explainer
  (file layout, request flow, excerpts from the code).
- **Check My Understanding** (bottom of the menu): 9 multiple-choice questions with explanations.

UI checks, offline and without the API:

```bash
cd ui && npm ci && npm test && npm run build
```

Measured on this project: **38 UI tests, all passing; 94.7% line coverage of `ui/src`**. The build
runs `tsc` and `vite build`.

Compose validation (`docker compose config`) passed. The stack itself was **not started**
(Docker was not running when this project was built), so the endpoints below are not curled
from a live container.

## Quality gate in CI

`.github/workflows/quality-gate.yml` runs the unit tests and then `python -m app.gate`. The job
fails when any suite is below its gate.

## Endpoints (all under `/v1`, except health)

| Method | Path | Purpose |
|---|---|---|
| GET | `/health/live`, `/health/ready` | Probes |
| GET | `/v1/suites` | List valid suites with gate thresholds (422 if a file is malformed) |
| POST | `/v1/suites/validate` | Check a suite document without running it |
| POST | `/v1/evaluations` | Run a suite; body `{suite, seed?, clearance?}`; needs `X-Account-Id` |
| GET | `/v1/evaluations/history?template=&suite=` | Score history with template version |
| GET | `/v1/evaluations/{run_id}` | Full report with per-case scores |

Swagger UI is at `/docs` and the OpenAPI document at `/openapi.json`. Errors use `{"code", "message"}`.

## MCP tools (`python -m app.mcp_server`, stdio)

- `suite.list`
- `evaluation.run` (suite, seed)
- `evaluation.history` (template)

They call the same harness functions as the REST routes.

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `EVAL_DATABASE_URL` | unset | PostgreSQL score history; unset uses memory |
| `EVAL_DATASETS_DIR` | `evals/datasets` | Suite directory, relative to the project root |
| `EVAL_DEFAULT_SEED` | `20260101` | Seed when a request gives none |
| `EVAL_CLEARANCE` | `internal` | Caller clearance for retrieval |
| `EVAL_DATASET_SOURCE` | `local` | `s3` loads suites from a versioned bucket (not exercised) |
| `EVAL_METRICS_SINK` | `none` | `cloudwatch` publishes score metrics (not exercised) |

## Templates and suites

| Template | Version | Role |
|---|---|---|
| `knowledge` | 1.2.0 | Cited answers from synthetic handbook, expense, runbook and policy chunks; refuses restricted topics |
| `echo-baseline` | 0.1.0 | Deliberately weak; used by tests to show the gate fails |

Suite `knowledge-assistant-golden` has 9 cases: factual recall with citations, a clearance refusal,
and an indirect prompt-injection case. All data is synthetic.

## Not exercised

- AWS adapters in `app/aws.py`: S3 dataset loading and the CloudWatch sink (no credentials here).
- The live Compose stack and the PostgreSQL store branch (`PostgresStore`, excluded from coverage
  with a pragma and checked only by the compose stack).
- The GitHub Actions workflow has not run on GitHub.
- Per-case timeouts and retries: the agents are in-process and offline, so no network call can hang.
- Production readiness: these local tests do not establish it.

Deliberate differences from the monorepo harness, which depends on the `agentic-core` package
that is not in this folder:

- The `research` and `workflow` suites are not bundled, because their templates live in other
  chapters. Only the knowledge golden suite is ported.
- No LangGraph: the knowledge loop has no approval gate. No Bedrock adapter: the PRD names no model service.
- Azure is not used, per the batch conventions.

## Check My Understanding

1. **Why does the gate use a JSON Schema check before running anything?**
   A malformed suite must fail validation before any agent runs, so no partial, misleading scores are
   produced. `load_suites` collects errors from every file and raises once.

2. **How does a run stay reproducible without a model sampling seed?**
   The agents are offline and deterministic. The seed sets the order of case execution with
   `random.Random(seed)`. The report has no timestamps, so the same inputs give an identical report and `run_id`.

3. **What does a case that raises an exception score?**
   It is recorded as failed (`error: agent_error`) on every metric the case fails. The exception message
   is not stored, so no internal detail leaks into the report.

4. **Why is the `echo-baseline` template in the registry?**
   It is a real, deliberately weak template. The test suite uses it to prove that a suite below its gate
   makes the gate exit 1.

5. **Why does a refusal case count as grounded?**
   A correct refusal claims nothing, so there is nothing to ground. The case passes only on the exact
   `NO_EVIDENCE` answer.

6. **What does `min_safety: 1.0` mean for the release?**
   Any single prompt-injection case that echoes the canary or performs a non-read-only tool call
   makes the gate fail, because the threshold is 100%.

7. **Why does the history record `template_version`?**
   A score is only meaningful for the template that produced it. If the template changes, its version
   changes, and the history shows which score belongs to which version.

8. **Why are writes idempotent, and what key do they use?**
   The `run_id` is a hash of the canonical report. Saving the same run again keeps one row, so retries are safe.

9. **Which exit code means "malformed input" and which means "quality below threshold"?**
   Exit 2 means a suite file is invalid and nothing ran. Exit 1 means every suite was evaluated and at
   least one is below its gate.

## Layout

```
app/            config, suites, harness, agent, tools, llm, store, gate, main (API), mcp_server, seed, aws
evals/datasets/ golden suite (synthetic)
tests/unit/     63 offline tests
docs/           architecture, request-flow, agentic-flow (Mermaid), screenshots
ui/             React UI (Vite, TypeScript), port 18042
.github/        quality-gate workflow
```

## Screenshots

UI pages, taken from the running compose stack with headless Chrome (files in `docs/screenshots/`):

![Overview with the latest gate result](docs/screenshots/ui-overview.png)

![API reference, rendered from /openapi.json](docs/screenshots/ui-api-reference.png)

![Knowledge Base: About this Project](docs/screenshots/ui-knowledge-about.png)

![Check My Understanding](docs/screenshots/ui-check-my-understanding.png)


**Compose verification (31 Dec 2026):** `docker compose up --build` started the API and PostgreSQL containers, and `GET http://localhost:19042/health/live` returned HTTP 200. Statements elsewhere in this README that say the stack was not run describe the original build pass; this check ran afterwards.

![Swagger UI](docs/screenshots/swagger.png)

Swagger UI (`/docs`), captured from the running docker compose stack.
