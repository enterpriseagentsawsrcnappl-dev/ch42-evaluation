import { useState } from 'react';
import { KEY_EXCERPTS, LAYOUT, REQUEST_FLOW } from '../../content/codeExplainer';

type Tab = 'layout' | 'flow' | 'excerpts';
const TABS: { id: Tab; label: string }[] = [
  { id: 'layout', label: 'Code layout' },
  { id: 'flow', label: 'Request flow' },
  { id: 'excerpts', label: 'Key excerpts' },
];

export function CodeExplainerPage() {
  const [tab, setTab] = useState<Tab>('layout');
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Knowledge Base</p>
          <h1>Code explainer</h1>
          <p className="subtitle">The app/ folder file by file, the request flow of one evaluation, and short excerpts from the real code.</p>
        </div>
      </header>

      <div className="tabbar" role="tablist" aria-label="Code explainer sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            className={`tab ${tab === t.id ? 'tab-active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'layout' && (
        <section role="tabpanel" id="panel-layout" aria-labelledby="tab-layout" className="stack">
          {LAYOUT.map((f) => (
            <article className="card enter" key={f.path}>
              <h3 className="file-path"><code>{f.path}</code></h3>
              <p>{f.role}</p>
              <p className="muted small">Excerpt from {f.excerptFrom}:</p>
              <pre className="snippet">{f.excerpt}</pre>
            </article>
          ))}
        </section>
      )}

      {tab === 'flow' && (
        <section role="tabpanel" id="panel-flow" aria-labelledby="tab-flow">
          <ol className="flow-steps">
            {REQUEST_FLOW.map((step, i) => (
              <li className="card flow-step enter" key={step.title} style={{ animationDelay: `${i * 0.08}s` }}>
                <span className="step-index">{i + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.detail}</p>
                  <p className="muted small"><code>{step.where}</code></p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {tab === 'excerpts' && (
        <section role="tabpanel" id="panel-excerpts" aria-labelledby="tab-excerpts" className="stack">
          {KEY_EXCERPTS.map((x) => (
            <article className="card enter" key={x.title}>
              <h3>{x.title}</h3>
              <p className="muted small"><code>{x.where}</code></p>
              <pre className="snippet">{x.code}</pre>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
