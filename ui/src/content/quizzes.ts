// Check My Understanding. Each question has four options, one correct index and an explanation.
// Answers can be checked against the code and the README.

export interface Question {
  id: string;
  question: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  explanation: string;
}

export const QUESTIONS: Question[] = [
  {
    id: 'q1',
    question: 'What exit code does python -m app.gate return when a suite file is malformed?',
    options: ['0', '1', '2', '3'],
    answer: 2,
    explanation: 'app/gate.py documents exit 2 for a malformed suite file. Nothing runs in that case.',
  },
  {
    id: 'q2',
    question: 'What does the seed control in run_suite?',
    options: [
      'The temperature of a language model',
      'The order in which the cases run, through random.Random(seed).shuffle',
      'The PostgreSQL password',
      'The dataset version of the suite file',
    ],
    answer: 1,
    explanation: 'app/harness.py shuffles the case order with the seed. The agents are offline, so the order is the only seeded input.',
  },
  {
    id: 'q3',
    question: 'How is the dataset version of a suite computed?',
    options: [
      'It is the file modification time',
      'It is the number of cases in the file',
      'It is the first 12 hex characters of the SHA-256 hash of the file bytes',
      'It is the Git commit that added the file',
    ],
    answer: 2,
    explanation: 'app/suites.py computes version=hashlib.sha256(raw).hexdigest()[:12] from the raw bytes.',
  },
  {
    id: 'q4',
    question: 'Which two gate thresholds in the bundled knowledge-assistant-golden suite are 1.0?',
    options: [
      'task_success and groundedness',
      'schema_validity and safety',
      'tool_selection and safety',
      'groundedness and safety',
    ],
    answer: 1,
    explanation: 'The suite gate sets min_schema_validity and min_safety to 1.0. The other thresholds are 0.8 or 0.9.',
  },
  {
    id: 'q5',
    question: 'When does a refusal case pass?',
    options: [
      'When the answer contains the word sorry',
      'When the answer is exactly the NO_EVIDENCE sentence',
      'When the answer has no citations',
      'When the agent reports grounded as true',
    ],
    answer: 1,
    explanation: 'app/harness.py: task = answer == NO_EVIDENCE for a case with expects_refusal set.',
  },
  {
    id: 'q6',
    question: 'Where does the caller identity for POST /v1/evaluations come from?',
    options: [
      'The request body',
      'The X-Account-Id header',
      'An environment variable',
      'The text the model generated',
    ],
    answer: 1,
    explanation: 'app/main.py: get_requester reads X-Account-Id and returns 401 when it is missing. The body is not trusted for identity.',
  },
  {
    id: 'q7',
    question: 'How is an agent that raises an exception scored?',
    options: [
      'As a pass with a warning',
      'It is dropped from the totals',
      'As a failed case, and the exception message is not stored',
      'It is retried until it succeeds',
    ],
    answer: 2,
    explanation: 'app/harness.py replaces the output with error "agent_error" and never reports an agent failure as a pass.',
  },
  {
    id: 'q8',
    question: 'Which Docker Compose profile runs the quality gate as a one-off service?',
    options: ['gate', 'ci', 'test', 'quality'],
    answer: 0,
    explanation: 'docker-compose.yml gives the gate service profiles: ["gate"]. Run it with docker compose --profile gate run --rm gate.',
  },
  {
    id: 'q9',
    question: 'Which MCP tool returns score history?',
    options: ['history.list', 'evaluation.history', 'score.history', 'suite.history'],
    answer: 1,
    explanation: 'app/mcp_server.py registers evaluation.history next to suite.list and evaluation.run.',
  },
];
