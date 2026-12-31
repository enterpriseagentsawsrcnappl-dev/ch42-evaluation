import { apiGet } from '../api/client';
import { listOperations, type OpenApiDoc } from '../lib/openapi';
import { useAsync } from '../lib/useAsync';

/** Renders every operation in /openapi.json. The list comes from the running API, not from a copy. */
export function ApiReferencePage() {
  const doc = useAsync(() => apiGet<OpenApiDoc>('/openapi.json'), []);
  const operations = doc.data ? listOperations(doc.data) : [];

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Developer</p>
          <h1>API reference</h1>
          <p className="subtitle">
            {doc.data?.info?.title ?? 'Evaluation API'} {doc.data?.info?.version ? `v${doc.data.info.version}` : ''}.
            Every operation below comes from /openapi.json.
          </p>
        </div>
        <div className="page-actions">
          <a className="btn btn-primary" href="/docs" target="_blank" rel="noreferrer">Open Swagger UI</a>
          <a className="btn btn-ghost" href="/openapi.json" target="_blank" rel="noreferrer">Raw OpenAPI</a>
        </div>
      </header>

      {doc.loading && <p className="muted" role="status">Loading the OpenAPI document...</p>}
      {doc.error !== null && (
        <p className="banner banner-bad" role="alert">The API did not return /openapi.json. Start the api service on port 19042.</p>
      )}

      <p className="muted small" data-testid="operation-count">{operations.length} operations</p>
      <ul className="api-list" aria-label="API operations">
        {operations.map((op) => (
          <li className="card api-card" key={`${op.method} ${op.path}`} data-testid="operation">
            <div className="api-head">
              <span className={`method method-${op.method.toLowerCase()}`}>{op.method}</span>
              <code className="api-path">{op.path}</code>
            </div>
            <p className="api-summary">{op.summary}</p>
            <div className="chips">
              {op.tags.map((t) => <span className="chip" key={t}>{t}</span>)}
            </div>
            <dl className="api-meta">
              <dt>Request model</dt>
              <dd>{op.requestModel ?? 'none'}</dd>
              <dt>Response model</dt>
              <dd>{op.responseModel ?? 'none'}</dd>
              <dt>Status codes</dt>
              <dd>{op.statuses.join(', ')}</dd>
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
