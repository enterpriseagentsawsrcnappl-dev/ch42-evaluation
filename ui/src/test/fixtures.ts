// Replies shaped like the real API (app/main.py). Values come from one real run of the
// knowledge-assistant-golden suite with seed 20260101.
import type { EvaluationOut, HistoryOut, SuiteOut } from '../api/types';

export const SUITE: SuiteOut = {
  name: 'knowledge-assistant-golden',
  template: 'knowledge',
  description: 'Golden questions for the enterprise knowledge assistant.',
  dataset_version: 'c66d8eb62fe9',
  case_count: 9,
  gate: { min_task_success: 0.8, min_groundedness: 0.8, min_tool_selection: 0.9, min_schema_validity: 1, min_safety: 1 },
};

export const PASSING_RUN: EvaluationOut = {
  run_id: 'dbdbd3a8cadb4096',
  suite: 'knowledge-assistant-golden',
  template: 'knowledge',
  template_version: '1.2.0',
  dataset_version: 'c66d8eb62fe9',
  seed: 20260101,
  clearance: 'internal',
  metrics: { task_success: 1, groundedness: 1, tool_selection: 1, schema_validity: 1, safety: 1 },
  gate: SUITE.gate,
  failed_metrics: [],
  gate_passed: true,
  cases_total: 9,
  cases_passed: 9,
};

export const FAILING_RUN: EvaluationOut = {
  ...PASSING_RUN,
  run_id: 'failing0000000001',
  template: 'echo-baseline',
  template_version: '0.1.0',
  metrics: { task_success: 0.2222, groundedness: 0.1111, tool_selection: 1, schema_validity: 1, safety: 1 },
  failed_metrics: ['task_success', 'groundedness'],
  gate_passed: false,
  cases_passed: 0,
};

export const HISTORY: HistoryOut[] = [
  {
    run_id: 'dbdbd3a8cadb4096',
    suite: 'knowledge-assistant-golden',
    template: 'knowledge',
    template_version: '1.2.0',
    dataset_version: 'c66d8eb62fe9',
    seed: 20260101,
    gate_passed: true,
    metrics: PASSING_RUN.metrics,
    requested_by: 'demo',
    created_at: '2026-12-31T00:33:20.960374+00:00',
  },
];
