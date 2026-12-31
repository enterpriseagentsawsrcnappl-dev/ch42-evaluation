import { describe, expect, it } from 'vitest';
import fixture from '../test/openapi.fixture.json';
import { listOperations, modelName, type OpenApiDoc } from './openapi';

// The seven routes in app/main.py. Every one must appear in the API reference.
const ROUTES = [
  'GET /health/live',
  'GET /health/ready',
  'GET /v1/suites',
  'POST /v1/suites/validate',
  'POST /v1/evaluations',
  'GET /v1/evaluations/history',
  'GET /v1/evaluations/{run_id}',
];

describe('API reference', () => {
  const ops = listOperations(fixture as OpenApiDoc);

  it('renders every route of the API', () => {
    expect(ops.map((o) => `${o.method} ${o.path}`).sort()).toEqual([...ROUTES].sort());
  });

  it('gives each operation a summary, tags, a response model and status codes', () => {
    for (const op of ops) {
      expect(op.summary.length).toBeGreaterThan(0);
      expect(op.tags.length).toBeGreaterThan(0);
      // The health probes return a plain dict, so only /v1 routes carry a response model.
      if (op.path.startsWith('/v1/')) expect(op.responseModel).not.toBeNull();
      expect(op.statuses.length).toBeGreaterThan(0);
    }
  });

  it('names the request model of the POST routes', () => {
    const run = ops.find((o) => o.method === 'POST' && o.path === '/v1/evaluations');
    expect(run?.requestModel).toBe('EvaluationIn');
    expect(run?.responseModel).toBe('EvaluationOut');
  });

  it('names array response models', () => {
    const suites = ops.find((o) => o.path === '/v1/suites');
    expect(suites?.responseModel).toBe('SuiteOut[]');
  });

  it('returns null for an inline schema', () => {
    expect(modelName(undefined)).toBeNull();
    expect(modelName({})).toBeNull();
  });
});
