import { ACCEPTANCE, IMPLEMENTED, NOT_EXERCISED, OUT_OF_SCOPE, PRD_REFERENCE, PURPOSE } from '../../content/about';

export function AboutPage() {
  const met = ACCEPTANCE.filter((c) => c.status.startsWith('Met')).length;
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Knowledge Base</p>
          <h1>About this Project</h1>
          <p className="subtitle">{PURPOSE}</p>
        </div>
      </header>

      <section className="grid-3">
        <article className="card kpi enter">
          <p className="kpi-label">Acceptance criteria</p>
          <p className="kpi-value count-up">{met}/{ACCEPTANCE.length}</p>
          <p className="kpi-hint">met by offline tests</p>
        </article>
        <article className="card kpi enter">
          <p className="kpi-label">Implemented items</p>
          <p className="kpi-value count-up">{IMPLEMENTED.length}</p>
          <p className="kpi-hint">see the list below</p>
        </article>
        <article className="card kpi enter">
          <p className="kpi-label">Not exercised</p>
          <p className="kpi-value count-up">{NOT_EXERCISED.length}</p>
          <p className="kpi-hint">needs AWS or live Docker</p>
        </article>
      </section>

      <section className="card">
        <h2>PRD</h2>
        <p><strong>{PRD_REFERENCE.id}</strong>, {PRD_REFERENCE.chapter}.</p>
        <p className="muted small">Location: {PRD_REFERENCE.path}</p>
      </section>

      <section className="card">
        <h2>What is implemented</h2>
        <ul className="list">
          {IMPLEMENTED.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>

      <section className="card">
        <h2>Not exercised</h2>
        <p className="muted small">Quoted from the README "Not exercised" section.</p>
        <ul className="list">
          {NOT_EXERCISED.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>

      <section className="card">
        <h2>Acceptance criteria (PRD section 8)</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Criterion</th><th>Status</th><th>Evidence</th></tr>
            </thead>
            <tbody>
              {ACCEPTANCE.map((c) => (
                <tr key={c.text}>
                  <td>{c.text}</td>
                  <td><span className={`pill ${c.status.startsWith('Met') ? 'pill-good' : 'pill-warn'}`}>{c.status}</span></td>
                  <td><code>{c.evidence}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Out of scope</h2>
        <ul className="list">
          {OUT_OF_SCOPE.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>
    </div>
  );
}
