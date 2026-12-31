import { useMemo, useState } from 'react';
import { GLOSSARY } from '../../content/glossary';

export function GlossaryPage() {
  const [query, setQuery] = useState('');
  const terms = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOSSARY;
    return GLOSSARY.filter((t) => `${t.term} ${t.definition} ${t.where}`.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Knowledge Base</p>
          <h1>Term glossary</h1>
          <p className="subtitle">{GLOSSARY.length} terms from this project, each with the file where it appears.</p>
        </div>
      </header>
      <div className="search-box">
        <input
          type="search"
          aria-label="Search terms"
          placeholder="Search terms, definitions or files"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <dl className="glossary" data-testid="glossary">
        {terms.map((t) => (
          <div className="term card enter" key={t.term}>
            <dt>{t.term}</dt>
            <dd>
              <p>{t.definition}</p>
              <p className="where"><span className="muted">Where:</span> <code>{t.where}</code></p>
            </dd>
          </div>
        ))}
      </dl>
      {terms.length === 0 && <p className="muted">No term matches "{query}".</p>}
    </div>
  );
}
