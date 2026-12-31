import { useState } from 'react';
import { QUESTIONS } from '../content/quizzes';

/** Check My Understanding: one question at a time, answers checked against the code and README. */
export function LearnPage() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const question = QUESTIONS[index];

  function choose(option: number) {
    if (picked !== null) return;
    setPicked(option);
    if (option === question.answer) setScore((s) => s + 1);
  }

  function next() {
    if (index + 1 >= QUESTIONS.length) {
      setFinished(true);
      return;
    }
    setIndex(index + 1);
    setPicked(null);
  }

  function restart() {
    setIndex(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Check My Understanding</p>
          <h1>Questions about this project</h1>
          <p className="subtitle">{QUESTIONS.length} multiple-choice questions. Each has one correct answer and an explanation.</p>
        </div>
      </header>

      {finished ? (
        <section className="card enter quiz-done" aria-live="polite">
          <p className="eyebrow">Result</p>
          <p className="score-ring" data-testid="score">{score}/{QUESTIONS.length}</p>
          <button type="button" className="btn btn-primary" onClick={restart}>Start again</button>
        </section>
      ) : (
        <section className="card enter" aria-labelledby="quiz-question">
          <div className="quiz-progress" role="progressbar" aria-valuemin={0} aria-valuemax={QUESTIONS.length} aria-valuenow={index + 1}>
            <div className="quiz-progress-fill" style={{ width: `${((index + 1) / QUESTIONS.length) * 100}%` }} />
          </div>
          <p className="muted small">Question {index + 1} of {QUESTIONS.length}</p>
          <h2 id="quiz-question">{question.question}</h2>
          <div className="stack">
            {question.options.map((option, i) => {
              const state =
                picked === null ? '' : i === question.answer ? 'option-correct' : i === picked ? 'option-wrong' : '';
              return (
                <button
                  key={option}
                  type="button"
                  className={`option card ${state}`}
                  onClick={() => choose(i)}
                  disabled={picked !== null}
                  aria-pressed={picked === i}
                >
                  <span className="option-letter">{String.fromCharCode(65 + i)}</span>
                  <span>{option}</span>
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="explain" role="status">
              <strong>{picked === question.answer ? 'Correct.' : 'Not quite.'}</strong> {question.explanation}
              <div className="row">
                <button type="button" className="btn btn-primary" onClick={next}>
                  {index + 1 >= QUESTIONS.length ? 'See result' : 'Next question'}
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
