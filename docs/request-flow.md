# Request flow

## Evaluation run through the API

```mermaid
sequenceDiagram
  participant C as "Client"
  participant API as "POST /v1/evaluations"
  participant S as "suites.load_suites"
  participant H as "harness.run_suite"
  participant A as "KnowledgeAgent"
  participant T as "tools.knowledge_search"
  participant ST as "Store"
  C->>API: suite name, optional seed, header X-Account-Id
  API->>S: load and validate every suite file
  alt malformed file
    S-->>API: SuiteValidationError
    API-->>C: 422 suite_invalid, no case runs
  else valid
    API->>H: run named suite with seed
    H->>H: shuffle case order with random.Random(seed)
    loop each case
      H->>A: run question and clearance
      A->>T: search visible chunks, min two shared words
      T-->>A: hits
      A-->>H: answer, citations, grounded, tool_calls
      H->>H: score five metrics for the case
    end
    H->>H: aggregate metrics and compare with gate
    H->>ST: save report, keyed by run id
    ST-->>H: new or already stored
    H-->>API: report
    API-->>C: 200 with gate_passed and failed_metrics
  end
```

## Quality gate in the build

```mermaid
sequenceDiagram
  participant CI as "Build job"
  participant G as "python -m app.gate"
  participant H as "evaluate per suite"
  CI->>G: run gate
  G->>G: validate all suites
  alt any suite invalid
    G-->>CI: exit 2
  else all valid
    loop each suite
      G->>H: evaluate with default seed
      H-->>G: report with gate_passed
    end
    alt any gate_passed false
      G-->>CI: exit 1, build fails
    else all pass
      G-->>CI: exit 0, build continues
    end
  end
```
