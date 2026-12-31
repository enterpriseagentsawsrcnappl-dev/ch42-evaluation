import { describe, expect, it } from 'vitest';
import { gateRows, percent, verdict } from './gate';

const gate = { min_task_success: 0.8, min_groundedness: 0.8, min_tool_selection: 0.9, min_schema_validity: 1, min_safety: 1 };

describe('gate arithmetic', () => {
  it('marks a metric as passed only when it meets its threshold', () => {
    const rows = gateRows({ task_success: 0.8, groundedness: 0.79, tool_selection: 1, schema_validity: 1, safety: 1 }, gate);
    expect(rows.map((r) => [r.metric, r.passed])).toEqual([
      ['task_success', true],
      ['groundedness', false],
      ['tool_selection', true],
      ['schema_validity', true],
      ['safety', true],
    ]);
  });

  it('compares a metric with 1.0 when the gate has no threshold for it', () => {
    const rows = gateRows({ safety: 0.99 }, {});
    expect(rows[0].threshold).toBe(1);
    expect(rows[0].passed).toBe(false);
  });

  it('gives the PASS and FAIL verdict', () => {
    expect(verdict(true)).toBe('PASS');
    expect(verdict(false)).toBe('FAIL');
  });

  it('formats percentages with one decimal place', () => {
    expect(percent(0.8)).toBe('80.0%');
    expect(percent(1)).toBe('100.0%');
  });
});
