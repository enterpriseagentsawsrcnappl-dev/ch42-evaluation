// Response shapes of the ch42 API (app/main.py). Field names match the OpenAPI document.

export interface ErrorBody {
  code: string;
  message: string;
}

export interface SuiteOut {
  name: string;
  template: string;
  description: string;
  dataset_version: string;
  case_count: number;
  gate: Record<string, number>;
}

export interface CaseOut {
  id: string;
  question: string;
  passed: boolean;
  answer_preview: string;
  scores: Record<string, boolean>;
  error?: string | null;
}

export interface EvaluationOut {
  run_id: string;
  suite: string;
  template: string;
  template_version: string;
  dataset_version: string;
  seed: number;
  clearance: string;
  metrics: Record<string, number>;
  gate: Record<string, number>;
  failed_metrics: string[];
  gate_passed: boolean;
  cases_total: number;
  cases_passed: number;
}

export interface EvaluationDetailOut extends EvaluationOut {
  cases: CaseOut[];
}

export interface HistoryOut {
  run_id: string;
  suite: string;
  template: string;
  template_version: string;
  dataset_version: string;
  seed: number;
  gate_passed: boolean;
  metrics: Record<string, number>;
  requested_by: string;
  created_at: string;
}

export interface ValidateOut {
  valid: boolean;
  errors: string[];
}
