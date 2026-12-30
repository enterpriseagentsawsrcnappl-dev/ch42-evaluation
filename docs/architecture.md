# Architecture

The project has three entry points (CLI gate, REST API, MCP server) that share one harness.

```mermaid
flowchart TD
  Suites[("evals/datasets JSON suites")] --> Validate["suites.load_suites JSON Schema check"]
  Validate --> Harness["harness.evaluate and run_suite"]
  Gate["app/gate.py CLI exit 0, 1 or 2"] --> Harness
  API["app/main.py FastAPI routes"] --> Harness
  MCP["app/mcp_server.py FastMCP tools"] --> Harness
  Harness --> Templates["agent.default_templates"]
  Templates --> Knowledge["KnowledgeAgent version 1.2.0"]
  Templates --> Echo["EchoBaseline version 0.1.0"]
  Knowledge --> Tools["tools.knowledge_search and mask"]
  Knowledge --> Model["llm.OfflineModel quote composer"]
  Tools --> Corpus[("seed.CORPUS synthetic chunks")]
  Harness --> Store["store.Store score history"]
  Store --> Memory["MemoryStore"]
  Store --> Postgres["PostgresStore eval_runs table"]
  Gate --> AWS["aws.py optional S3 datasets and CloudWatch sink"]
```

## Components

| File | Role |
|---|---|
| `app/suites.py` | Suite JSON Schema, duplicate and template checks, dataset version hash. Runs before any case. |
| `app/harness.py` | Seeded case order, five metrics per case, aggregate, gate comparison, run id. |
| `app/agent.py` | Agent templates with a name and version. The knowledge agent is a plain loop. |
| `app/tools.py` | Clearance-filtered retrieval and masking. The only place side effects could happen. |
| `app/llm.py` | Deterministic offline answer composer. No cloud model is called. |
| `app/store.py` | Score history; idempotent writes keyed by the run id. |
| `app/gate.py` | Quality gate CLI for the build. |
| `app/main.py` | REST API with Swagger at `/docs`. |
| `app/mcp_server.py` | MCP tools that call the same harness. |
| `app/aws.py` | S3 dataset source and CloudWatch metrics sink, used only when configured. |
