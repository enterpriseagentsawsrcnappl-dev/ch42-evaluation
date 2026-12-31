import { describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import fixture from '../test/openapi.fixture.json';
import App from '../App';
import { mockFetch, reply } from '../test/fetchMock';
import { FAILING_RUN, HISTORY, PASSING_RUN, SUITE } from '../test/fixtures';
import { renderAt } from '../test/render';
import { OverviewPage, parseSeed } from './OverviewPage';

function apiRoutes(runReply: unknown = PASSING_RUN) {
  return [
    ['GET', '/v1/suites', [SUITE]],
    ['GET', '/v1/evaluations/history', HISTORY],
    ['GET', '/openapi.json', fixture],
    ['GET', '/v1/evaluations/:run_id', PASSING_RUN],
    ['POST', '/v1/evaluations', () => reply(runReply, 200)],
  ] as Parameters<typeof mockFetch>[0];
}

/** Waits until the suite list has loaded and the first suite is selected. */
async function suiteLoaded() {
  await waitFor(() => expect(screen.getByLabelText('Suite')).toHaveValue(SUITE.name));
}

describe('routing: every left-menu item renders its page', () => {
  const pages: [string, RegExp][] = [
    ['/', /golden-set evaluation and quality gate/i],
    ['/api', /^api reference$/i],
    ['/knowledge/glossary', /^term glossary$/i],
    ['/knowledge/about', /^about this project$/i],
    ['/knowledge/tools', /tools & frameworks/i],
    ['/knowledge/code', /^code explainer$/i],
    ['/learn', /questions about this project/i],
  ];

  it.each(pages)('%s shows its heading', async (route, heading) => {
    mockFetch(apiRoutes());
    renderAt(<App />, route);
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('shows the left menu with Check My Understanding at the bottom', () => {
    mockFetch(apiRoutes());
    renderAt(<App />, '/');
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    for (const label of ['Overview', 'API reference', 'Term glossary', 'About this Project', 'Tools & Frameworks', 'Code explainer']) {
      expect(within(nav).getByRole('link', { name: label })).toBeInTheDocument();
    }
    expect(document.querySelector('.nav-footer')?.textContent).toContain('Check My Understanding');
  });

  it('sends an unknown path to a not-found panel', async () => {
    mockFetch(apiRoutes());
    renderAt(<App />, '/no-such-page');
    expect(await screen.findByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });

  it('redirects /knowledge to the glossary', async () => {
    mockFetch(apiRoutes());
    renderAt(<App />, '/knowledge');
    expect(await screen.findByRole('heading', { name: /^term glossary$/i })).toBeInTheDocument();
  });
});

describe('API reference page', () => {
  it('lists every operation from /openapi.json and links to Swagger', async () => {
    mockFetch(apiRoutes());
    renderAt(<App />, '/api');
    const items = await screen.findAllByTestId('operation');
    expect(items).toHaveLength(7);
    expect(screen.getByTestId('operation-count')).toHaveTextContent('7 operations');
    expect(screen.getByRole('link', { name: /open swagger ui/i })).toHaveAttribute('href', '/docs');
  });

  it('shows an error when the document cannot be loaded', async () => {
    mockFetch([['GET', '/openapi.json', () => reply({ code: 'down', message: 'down' }, 503)]]);
    renderAt(<App />, '/api');
    expect(await screen.findByRole('alert')).toHaveTextContent(/did not return/i);
  });
});

describe('overview: run an evaluation and show the gate', () => {
  it('shows PASS and the threshold rows after a passing run, sending the account header', async () => {
    const fetch = mockFetch(apiRoutes(PASSING_RUN));
    renderAt(<OverviewPage />, '/');
    await suiteLoaded();

    fireEvent.click(screen.getByRole('button', { name: /run suite/i }));
    const result = await screen.findByTestId('run-result');
    expect(within(result).getByText('Gate PASS')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '9 of 9 cases passed' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Groundedness 100.0% against threshold 80.0%' })).toBeInTheDocument();

    const post = fetch.to('POST', '/v1/evaluations')[0];
    expect(post.headers['x-account-id']).toBe('ui-demo-operator');
    expect(post.body).toEqual({ suite: SUITE.name, seed: 20260101 });
  });

  it('shows FAIL and the metrics below threshold after a failing run', async () => {
    mockFetch(apiRoutes(FAILING_RUN));
    renderAt(<OverviewPage />, '/');
    await suiteLoaded();
    fireEvent.click(screen.getByRole('button', { name: /run suite/i }));
    const result = await screen.findByTestId('run-result');
    expect(within(result).getByText('Gate FAIL')).toBeInTheDocument();
    expect(screen.getByText(/below threshold: task_success, groundedness/i)).toBeInTheDocument();
  });

  it('shows the API error envelope when the run is rejected', async () => {
    mockFetch([
      ['GET', '/v1/suites', [SUITE]],
      ['GET', '/v1/evaluations/history', []],
      ['POST', '/v1/evaluations', () => reply({ code: 'not_found', message: 'suite not found' }, 404)],
    ]);
    renderAt(<OverviewPage />, '/');
    await suiteLoaded();
    fireEvent.click(screen.getByRole('button', { name: /run suite/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('not_found: suite not found');
  });

  it('rejects a seed that is not a whole number without calling the API', async () => {
    const fetch = mockFetch(apiRoutes());
    renderAt(<OverviewPage />, '/');
    await suiteLoaded();
    fireEvent.change(screen.getByRole('textbox', { name: /^seed/i }), { target: { value: '-1' } });
    fireEvent.click(screen.getByRole('button', { name: /run suite/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/whole number/i);
    expect(fetch.to('POST', '/v1/evaluations')).toHaveLength(0);
  });

  it('shows the newest stored run with its gate when the page opens', async () => {
    mockFetch(apiRoutes());
    renderAt(<OverviewPage />, '/');
    const result = await screen.findByTestId('run-result');
    expect(within(result).getByText('Latest stored run')).toBeInTheDocument();
    expect(within(result).getByText('Gate PASS')).toBeInTheDocument();
  });

  it('shows the empty history message when no run exists', async () => {
    mockFetch([
      ['GET', '/v1/suites', [SUITE]],
      ['GET', '/v1/evaluations/history', []],
    ]);
    renderAt(<OverviewPage />, '/');
    expect(await screen.findByText(/no runs yet/i)).toBeInTheDocument();
  });

  it('parses seeds in the API range only', () => {
    expect(parseSeed('20260101')).toBe(20260101);
    expect(parseSeed('0')).toBe(0);
    expect(parseSeed('2147483648')).toBeNull();
    expect(parseSeed('1.5')).toBeNull();
    expect(parseSeed('abc')).toBeNull();
  });
});

describe('knowledge base and learn pages', () => {
  it('the code explainer switches between its three tabs', async () => {
    mockFetch(apiRoutes());
    renderAt(<App />, '/knowledge/code');
    expect(await screen.findByText('app/harness.py')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Request flow' }));
    expect(screen.getByText('Validate every suite file')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Key excerpts' }));
    expect(screen.getByText('Seeded execution order')).toBeInTheDocument();
  });

  it('the glossary filters terms by search text', async () => {
    mockFetch(apiRoutes());
    renderAt(<App />, '/knowledge/glossary');
    fireEvent.change(screen.getByLabelText('Search terms'), { target: { value: 'canary' } });
    const list = screen.getByTestId('glossary');
    expect(within(list).getByText('Safety and canary')).toBeInTheDocument();
    expect(within(list).queryByText('Seed')).toBeNull();
  });

  it('Check My Understanding answers every question and shows a score', async () => {
    mockFetch(apiRoutes());
    renderAt(<App />, '/learn');
    for (let i = 0; i < 9; i++) {
      const options = document.querySelectorAll<HTMLButtonElement>('.option');
      fireEvent.click(options[0]);
      expect(await screen.findByRole('status')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /next question|see result/i }));
    }
    expect(screen.getByTestId('score')).toHaveTextContent(/^\d\/9$/);
  });
});
