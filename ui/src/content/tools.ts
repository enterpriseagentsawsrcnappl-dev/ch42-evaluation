// Tools & Frameworks. Versions are copied from pyproject.toml, ui/package.json, the Dockerfiles and docker-compose.yml.

export interface Tool {
  name: string;
  version: string;
  role: string;
  group: 'Backend' | 'Data' | 'Testing' | 'Frontend' | 'Runtime and delivery';
}

export const TOOLS: Tool[] = [
  { name: 'FastAPI', version: '0.169.0', role: 'HTTP API, request validation and the OpenAPI document (/docs, /openapi.json).', group: 'Backend' },
  { name: 'Uvicorn', version: '0.38.0', role: 'ASGI server that runs app.main:app.', group: 'Backend' },
  { name: 'Pydantic', version: '2.14.4', role: 'Request and response models for every route.', group: 'Backend' },
  { name: 'pydantic-settings', version: '2.10.1', role: 'Reads Settings from EVAL_* environment variables.', group: 'Backend' },
  { name: 'jsonschema', version: '4.26.0', role: 'Draft 2020-12 validation of suite files before any run.', group: 'Backend' },
  { name: 'MCP Python SDK (FastMCP)', version: '1.30.0', role: 'Exposes suite.list, evaluation.run and evaluation.history over stdio.', group: 'Backend' },
  { name: 'boto3', version: '1.40.0', role: 'S3 dataset source and CloudWatch sink in app/aws.py. Not exercised by the tests.', group: 'Backend' },
  { name: 'PostgreSQL 16 (pgvector image)', version: 'pgvector/pgvector:pg16', role: 'Score history table eval_runs when EVAL_DATABASE_URL is set. The code stores relational rows and does not use vector columns.', group: 'Data' },
  { name: 'psycopg', version: '3.3.11', role: 'PostgreSQL driver for PostgresStore.', group: 'Data' },
  { name: 'pytest', version: '8.4.1', role: 'Unit tests in tests/unit (offline).', group: 'Testing' },
  { name: 'pytest-cov', version: '6.2.1', role: 'Line coverage of app/.', group: 'Testing' },
  { name: 'httpx', version: '0.29.0', role: 'Test client for the FastAPI app.', group: 'Testing' },
  { name: 'React', version: '^18.3.1', role: 'Single-page UI: Overview, API reference, Knowledge Base, Check My Understanding.', group: 'Frontend' },
  { name: 'React Router', version: '^7.18.8', role: 'Client-side routes for each left-menu item.', group: 'Frontend' },
  { name: 'Vite', version: '^7.3.8', role: 'Dev server, production build and preview. Proxies /v1, /health, /openapi.json and /docs to the API.', group: 'Frontend' },
  { name: 'TypeScript', version: '^5.6.3', role: 'Type checking (npm run typecheck).', group: 'Frontend' },
  { name: 'Vitest and Testing Library', version: 'vitest ^3.2.7, @testing-library/react ^16.1.0', role: 'Offline UI tests with a stubbed fetch; no backend needed.', group: 'Testing' },
  { name: 'Python', version: '3.12', role: 'Runtime of the API image (python:3.12-slim) and the CI job.', group: 'Runtime and delivery' },
  { name: 'Node.js', version: '22', role: 'Build image for the UI (node:22-alpine).', group: 'Runtime and delivery' },
  { name: 'Docker Compose', version: 'compose file v2 syntax', role: 'Runs postgres, api, ui; the gate service runs under the gate profile.', group: 'Runtime and delivery' },
  { name: 'GitHub Actions', version: 'checkout v4, setup-python v5', role: 'quality-gate.yml runs the unit tests and python -m app.gate on pull requests.', group: 'Runtime and delivery' },
];
