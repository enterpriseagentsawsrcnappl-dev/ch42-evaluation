import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { Icon, type IconName } from './icons';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
}

/** Left menu, top to bottom. "Check My Understanding" sits at the bottom, outside the groups. */
export const MENU: { label: string; items: NavItem[] }[] = [
  { label: 'Overview', items: [{ to: '/', label: 'Overview', icon: 'dashboard', end: true }] },
  { label: 'Developer', items: [{ to: '/api', label: 'API reference', icon: 'api' }] },
  {
    label: 'Knowledge Base',
    items: [
      { to: '/knowledge/glossary', label: 'Term glossary', icon: 'glossary' },
      { to: '/knowledge/about', label: 'About this Project', icon: 'about' },
      { to: '/knowledge/tools', label: 'Tools & Frameworks', icon: 'tools' },
      { to: '/knowledge/code', label: 'Code explainer', icon: 'code' },
    ],
  },
];

export const LEARN_ITEM: NavItem = { to: '/learn', label: 'Check My Understanding', icon: 'learn' };

export function AppShell() {
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  const linkClass = ({ isActive }: { isActive: boolean }) => `nav-link ${isActive ? 'nav-link-active' : ''}`;

  return (
    <div className={`shell ${navOpen ? 'nav-open' : ''}`}>
      <aside className="sidebar" id="primary-nav" aria-label="Primary">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Icon name="shield" size={20} />
          </span>
          <div>
            <strong>Agent Evaluation</strong>
            <span className="brand-sub">Golden sets and quality gate</span>
          </div>
        </div>
        <nav aria-label="Main navigation" className="nav">
          {MENU.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-label" id={`nav-${group.label.replace(/\W+/g, '-').toLowerCase()}`}>{group.label}</p>
              <ul aria-labelledby={`nav-${group.label.replace(/\W+/g, '-').toLowerCase()}`}>
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink to={item.to} end={item.end} className={linkClass} onClick={() => setNavOpen(false)}>
                      <Icon name={item.icon} />
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="nav-footer">
          <hr className="nav-divider" />
          <NavLink to={LEARN_ITEM.to} className={linkClass} onClick={() => setNavOpen(false)}>
            <Icon name={LEARN_ITEM.icon} />
            <span>{LEARN_ITEM.label}</span>
          </NavLink>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <button
            type="button"
            className="btn btn-ghost btn-icon nav-toggle"
            aria-expanded={navOpen}
            aria-controls="primary-nav"
            onClick={() => setNavOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            <Icon name="menu" />
          </button>
          <div className="topbar-meta">
            <span className="chip"><span className="chip-label">API</span> /v1 on port 19042</span>
            <span className="chip chip-muted">UI port 18042</span>
          </div>
          <div className="topbar-user">
            <a className="btn btn-ghost btn-sm" href="/docs" target="_blank" rel="noreferrer">
              <Icon name="external" size={16} /> Swagger
            </a>
          </div>
        </header>
        <main id="main" className="content" key={location.pathname.split('/')[1] ?? 'root'} tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
