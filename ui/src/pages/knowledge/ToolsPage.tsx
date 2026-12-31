import { TOOLS, type Tool } from '../../content/tools';

const GROUPS: Tool['group'][] = ['Backend', 'Data', 'Testing', 'Frontend', 'Runtime and delivery'];

export function ToolsPage() {
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Knowledge Base</p>
          <h1>Tools & Frameworks</h1>
          <p className="subtitle">Each tool the project uses, with its version and role. Versions are from pyproject.toml, ui/package.json and the Dockerfiles.</p>
        </div>
      </header>
      {GROUPS.map((group) => (
        <section key={group} aria-labelledby={`group-${group.replace(/\W+/g, '-')}`}>
          <h2 id={`group-${group.replace(/\W+/g, '-')}`}>{group}</h2>
          <div className="tool-grid">
            {TOOLS.filter((t) => t.group === group).map((tool) => (
              <article className="card tool-card enter" key={tool.name}>
                <h3>{tool.name}</h3>
                <p className="version"><code>{tool.version}</code></p>
                <p className="muted small">{tool.role}</p>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
