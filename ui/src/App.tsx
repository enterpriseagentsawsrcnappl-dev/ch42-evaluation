import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { OverviewPage } from './pages/OverviewPage';
import { ApiReferencePage } from './pages/ApiReferencePage';
import { GlossaryPage } from './pages/knowledge/GlossaryPage';
import { AboutPage } from './pages/knowledge/AboutPage';
import { ToolsPage } from './pages/knowledge/ToolsPage';
import { CodeExplainerPage } from './pages/knowledge/CodeExplainerPage';
import { LearnPage } from './pages/LearnPage';

/** Route table. Every left-menu item has its own route. */
export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<OverviewPage />} />
        <Route path="api" element={<ApiReferencePage />} />
        <Route path="knowledge" element={<Navigate to="/knowledge/glossary" replace />} />
        <Route path="knowledge/glossary" element={<GlossaryPage />} />
        <Route path="knowledge/about" element={<AboutPage />} />
        <Route path="knowledge/tools" element={<ToolsPage />} />
        <Route path="knowledge/code" element={<CodeExplainerPage />} />
        <Route path="learn" element={<LearnPage />} />
        <Route path="*" element={
          <section className="card enter">
            <h1>Page not found</h1>
            <p className="muted">Use the left menu to choose a page.</p>
          </section>
        } />
      </Route>
    </Routes>
  );
}
