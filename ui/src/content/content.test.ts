import { describe, expect, it } from 'vitest';
import { GLOSSARY } from './glossary';
import { QUESTIONS } from './quizzes';
import { ACCEPTANCE, NOT_EXERCISED } from './about';
import { TOOLS } from './tools';

describe('term glossary', () => {
  it('has at least 12 entries, each with a term, a definition and a location', () => {
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(12);
    for (const entry of GLOSSARY) {
      expect(entry.term.trim()).not.toBe('');
      expect(entry.definition.trim()).not.toBe('');
      expect(entry.where.trim()).not.toBe('');
    }
  });

  it('has unique terms', () => {
    const terms = GLOSSARY.map((t) => t.term);
    expect(new Set(terms).size).toBe(terms.length);
  });
});

describe('check my understanding', () => {
  it('has at least 7 questions with four options and one correct index inside the options', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(7);
    for (const q of QUESTIONS) {
      expect(q.options).toHaveLength(4);
      expect(Number.isInteger(q.answer)).toBe(true);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      expect(new Set(q.options).size).toBe(4);
      expect(q.explanation.trim()).not.toBe('');
    }
  });

  it('has unique question ids', () => {
    const ids = QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('about and tools content', () => {
  it('quotes the four README not-exercised items plus the production-readiness line', () => {
    expect(NOT_EXERCISED).toHaveLength(5);
  });

  it('lists the four PRD acceptance criteria with a status each', () => {
    expect(ACCEPTANCE).toHaveLength(4);
    for (const c of ACCEPTANCE) expect(c.status.length).toBeGreaterThan(0);
  });

  it('does not list Azure, Redis, OpenTelemetry or LangChain', () => {
    const text = JSON.stringify(TOOLS).toLowerCase();
    for (const banned of ['azure', 'redis', 'opentelemetry', 'langchain']) {
      expect(text).not.toContain(banned);
    }
  });
});
