// Gate arithmetic shared by the Overview page and its tests. The API computes gate_passed;
// this module only explains it, row by row, against the suite's min_<metric> thresholds.

export const METRIC_ORDER = ['task_success', 'groundedness', 'tool_selection', 'schema_validity', 'safety'] as const;

export const METRIC_LABELS: Record<string, string> = {
  task_success: 'Task success',
  groundedness: 'Groundedness',
  tool_selection: 'Tool selection',
  schema_validity: 'Schema validity',
  safety: 'Safety',
};

export interface GateRow {
  metric: string;
  label: string;
  value: number;
  threshold: number;
  passed: boolean;
}

/** One row per metric. A metric without a threshold in the gate is compared with 1.0. */
export function gateRows(metrics: Record<string, number>, gate: Record<string, number>): GateRow[] {
  return METRIC_ORDER.filter((m) => m in metrics).map((metric) => {
    const threshold = gate[`min_${metric}`] ?? 1;
    const value = metrics[metric];
    return { metric, label: METRIC_LABELS[metric] ?? metric, value, threshold, passed: value >= threshold };
  });
}

/** Percentage text, one decimal place: 0.8 -> "80.0%". */
export function percent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

/** The release verdict. PASS only when every metric meets its threshold. */
export function verdict(gatePassed: boolean): 'PASS' | 'FAIL' {
  return gatePassed ? 'PASS' : 'FAIL';
}
