// Animated SVG of the evaluation pipeline. Motion is CSS only (eval.css) and is switched off
// by prefers-reduced-motion. The labels describe the real steps in app/harness.py and app/gate.py.

const NODES = [
  { x: 10, label: 'Suite JSON', sub: 'schema check' },
  { x: 150, label: 'Harness', sub: 'seeded case order' },
  { x: 290, label: 'Agent template', sub: 'knowledge 1.2.0' },
  { x: 430, label: 'Scorer', sub: 'five metrics' },
  { x: 570, label: 'Gate', sub: 'min_<metric>' },
  { x: 710, label: 'Score history', sub: 'run store' },
];

export function EvaluationFlow() {
  return (
    <svg className="eval-flow" viewBox="0 0 860 120" role="img" aria-labelledby="flow-title flow-desc">
      <title id="flow-title">Evaluation pipeline</title>
      <desc id="flow-desc">A suite is validated, run by the harness against an agent template, scored, compared with the gate and stored.</desc>
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0L10 5L0 10z" fill="var(--accent)" />
        </marker>
      </defs>
      <circle className="eval-flow-dot" r={6} cx={70} cy={60} />
      {NODES.slice(0, -1).map((n, i) => (
        <line
          key={`line-${n.label}`}
          className="eval-flow-line"
          x1={n.x + 120}
          y1={60}
          x2={NODES[i + 1].x}
          y2={60}
          markerEnd="url(#arrow)"
          style={{ animationDelay: `${i * 0.25}s` }}
        />
      ))}
      {NODES.map((n, i) => (
        <g key={n.label} className="eval-flow-node" style={{ animationDelay: `${i * 0.12}s` }}>
          <rect x={n.x} y={30} width={120} height={60} rx={14} />
          <text x={n.x + 60} y={56} textAnchor="middle" className="eval-flow-label">{n.label}</text>
          <text x={n.x + 60} y={76} textAnchor="middle" className="eval-flow-sub">{n.sub}</text>
        </g>
      ))}
    </svg>
  );
}
