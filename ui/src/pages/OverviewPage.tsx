import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, DEMO_ACCOUNT, apiGet, apiPost } from '../api/client';
import type { EvaluationDetailOut, EvaluationOut, HistoryOut, SuiteOut } from '../api/types';
import { EvaluationFlow } from '../components/EvaluationFlow';
import { gateRows, percent, verdict } from '../lib/gate';
import { useAsync } from '../lib/useAsync';

const DEFAULT_SEED = '20260101';
const MAX_SEED = 2 ** 31 - 1;

type RunState =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'done'; result: EvaluationOut }
  | { status: 'error'; message: string };

/** Parses the seed field. Returns null when it is not a whole number in the API's range. */
export function parseSeed(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const value = Number(text.trim());
  return value >= 0 && value <= MAX_SEED ? value : null;
}

function GateBadge({ passed }: { passed: boolean }) {
  const label = verdict(passed);
  return (
    <span className={`pill ${passed ? 'pill-good' : 'pill-bad'} gate-badge`}>
      <span className="pill-dot" aria-hidden="true" />
      Gate {label}
    </span>
  );
}

/** Ring that shows cases passed out of cases total. The stroke animates through CSS. */
function CaseRing({ passed, total }: { passed: number; total: number }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const fraction = total > 0 ? passed / total : 0;
  return (
    <svg className="case-ring" viewBox="0 0 120 120" role="img" aria-label={`${passed} of ${total} cases passed`}>
      <circle cx="60" cy="60" r={radius} className="case-ring-track" />
      <circle
        cx="60"
        cy="60"
        r={radius}
        className="case-ring-fill"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - fraction)}
      />
      <text x="60" y="66" textAnchor="middle" className="case-ring-text">{passed}/{total}</text>
    </svg>
  );
}

export function OverviewPage() {
  const suites = useAsync(() => apiGet<SuiteOut[]>('/v1/suites'), []);
  const history = useAsync(() => apiGet<HistoryOut[]>('/v1/evaluations/history'), []);
  const [suite, setSuite] = useState('');
  const [seedText, setSeedText] = useState(DEFAULT_SEED);
  const [run, setRun] = useState<RunState>({ status: 'idle' });
  // The newest stored run (the store keeps history oldest first) is shown until a new run finishes.
  const lastId = history.data && history.data.length > 0 ? history.data[history.data.length - 1].run_id : null;
  const lastDetail = useAsync(
    () => (lastId ? apiGet<EvaluationDetailOut>(`/v1/evaluations/${lastId}`) : Promise.resolve(null)),
    [lastId],
  );

  useEffect(() => {
    if (!suite && suites.data && suites.data.length > 0) setSuite(suites.data[0].name);
  }, [suites.data, suite]);

  const selected = suites.data?.find((s) => s.name === suite) ?? null;
  const fromThisRun = run.status === 'done';
  const latest: EvaluationOut | null = fromThisRun ? run.result : lastDetail.data;

  async function onRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const seed = parseSeed(seedText);
    if (!suite) return;
    if (seed === null) {
      setRun({ status: 'error', message: `Seed must be a whole number from 0 to ${MAX_SEED}.` });
      return;
    }
    setRun({ status: 'running' });
    try {
      const result = await apiPost<EvaluationOut>('/v1/evaluations', { suite, seed }, { 'X-Account-Id': DEMO_ACCOUNT });
      setRun({ status: 'done', result });
      history.reload();
    } catch (err) {
      const message = err instanceof ApiError ? `${err.code}: ${err.message}` : 'The evaluation request failed.';
      setRun({ status: 'error', message });
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Golden-set evaluation and quality gate</h1>
          <p className="subtitle">
            Run a suite against its agent template. The gate passes only when every metric meets its threshold.
          </p>
        </div>
      </header>

      <EvaluationFlow />

      <section className="grid-4 kpi-grid" aria-label="Status">
        <article className="card kpi enter">
          <p className="kpi-label">Suites loaded</p>
          <p className="kpi-value count-up">{suites.data?.length ?? '-'}</p>
          <p className="kpi-hint">Valid files in evals/datasets</p>
        </article>
        <article className="card kpi enter">
          <p className="kpi-label">Cases in selected suite</p>
          <p className="kpi-value count-up">{selected?.case_count ?? '-'}</p>
          <p className="kpi-hint">{selected ? `template ${selected.template}` : 'no suite selected'}</p>
        </article>
        <article className="card kpi enter">
          <p className="kpi-label">Last gate result</p>
          <p className="kpi-value">{latest ? verdict(latest.gate_passed) : '-'}</p>
          <p className="kpi-hint">{latest ? `run ${latest.run_id}` : 'run a suite below'}</p>
        </article>
        <article className="card kpi enter">
          <p className="kpi-label">Runs in history</p>
          <p className="kpi-value count-up">{history.data?.length ?? '-'}</p>
          <p className="kpi-hint">Stored with template version</p>
        </article>
      </section>

      <div className="two-col">
        <section className="card" aria-labelledby="run-heading">
          <div className="card-head"><h2 id="run-heading">Run an evaluation</h2></div>
          {suites.error !== null && (
            <p className="banner banner-bad" role="alert">Could not load suites: {String((suites.error as Error).message)}</p>
          )}
          <form className="form-grid" onSubmit={onRun}>
            <label className="field">
              <span>Suite</span>
              <select value={suite} onChange={(e) => setSuite(e.target.value)} disabled={!suites.data?.length}>
                {(suites.data ?? []).map((s) => (
                  <option key={s.name} value={s.name}>{s.name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Seed</span>
              <input value={seedText} onChange={(e) => setSeedText(e.target.value)} inputMode="numeric" aria-describedby="seed-hint" />
              <small id="seed-hint" className="hint">Fixes the case order. The same seed gives the same report.</small>
            </label>
            <div className="span-2 row">
              <button className="btn btn-primary" type="submit" disabled={!suite || run.status === 'running'}>
                {run.status === 'running' ? 'Running...' : 'Run suite'}
              </button>
              {run.status === 'running' && <span className="spinner" aria-label="running" />}
            </div>
          </form>
          {run.status === 'error' && <p className="banner banner-bad" role="alert">{run.message}</p>}

          {latest && (
            <div className="gate-result enter" aria-live="polite" data-testid="run-result">
              <p className="eyebrow">{fromThisRun ? 'Result of this run' : 'Latest stored run'}</p>
              <div className="gate-head">
                <GateBadge passed={latest.gate_passed} />
                <CaseRing passed={latest.cases_passed} total={latest.cases_total} />
              </div>
              <p className="muted small">
                {latest.suite} on {latest.template}@{latest.template_version}, seed {latest.seed}, run {latest.run_id}
              </p>
              {latest.failed_metrics.length > 0 && (
                <p className="banner banner-bad">Below threshold: {latest.failed_metrics.join(', ')}</p>
              )}
              {gateRows(latest.metrics, latest.gate).map((row) => (
                <div className="bar-row" key={row.metric}>
                  <div className="bar-label">
                    <span>{row.label}</span>
                    <span className="bar-value">
                      {percent(row.value)} / min {percent(row.threshold)} {row.passed ? 'met' : 'missed'}
                    </span>
                  </div>
                  <div className="bar-track gate-track" role="img" aria-label={`${row.label} ${percent(row.value)} against threshold ${percent(row.threshold)}`}>
                    <div className={`bar-fill ${row.passed ? 'bar-good' : 'bar-bad'}`} style={{ width: `${row.value * 100}%` }} />
                    <span className="gate-marker" style={{ left: `${row.threshold * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card" aria-labelledby="history-heading">
          <div className="card-head"><h2 id="history-heading">Score history</h2></div>
          {history.error !== null && <p className="banner banner-bad" role="alert">History unavailable.</p>}
          {history.data && history.data.length === 0 && (
            <div className="empty-state"><h3>No runs yet</h3><p className="muted">Run a suite to create the first score.</p></div>
          )}
          {history.data && history.data.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Suite</th><th>Template</th><th>Gate</th><th>Run</th></tr>
                </thead>
                <tbody>
                  {history.data.map((h) => (
                    <tr key={h.run_id}>
                      <td>{h.suite}</td>
                      <td>{h.template}@{h.template_version}</td>
                      <td><GateBadge passed={h.gate_passed} /></td>
                      <td className="mono">{h.run_id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
