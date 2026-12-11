import { LANES, ORDER_STEPS, type Lane } from "../lib/orderSteps";

const WIDTH = 900;
const LANE_X: Record<Lane, number> = { browser: 90, api: 270, db: 470, redis: 650, worker: 815 };
const TOP = 96;
const STEP = 52;

/** A small sequence diagram of placing an order, drawn as SVG. */
export function SequenceDiagram() {
  const height = TOP + ORDER_STEPS.length * STEP + 36;
  const txTop = TOP + STEP * 1 - 30;
  const txBottom = TOP + STEP * 2 + 36;
  return (
    // Focusable, so keyboard users can scroll it sideways on narrow screens.
    <div className="diagram-scroll" tabIndex={0} role="region" aria-label="Sequence diagram">
      <svg
        className="diagram"
        viewBox={`0 0 ${WIDTH} ${height}`}
        role="img"
        aria-labelledby="diagram-title diagram-desc"
      >
        <title id="diagram-title">Placing an order, step by step</title>
        <desc id="diagram-desc">
          {ORDER_STEPS.map((s, i) => `${i + 1}. ${s.from} to ${s.to}: ${s.label}.`).join(" ")}
        </desc>
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0 10 5 0 10z" className="diagram-arrowhead" />
          </marker>
        </defs>

        <rect
          className="diagram-tx"
          x={LANE_X.api - 70}
          y={txTop}
          width={LANE_X.db - LANE_X.api + 140}
          height={txBottom - txTop}
          rx="10"
        />
        <text className="diagram-tx-label" x={LANE_X.db + 58} y={txBottom - 9} textAnchor="end">
          one transaction
        </text>

        {LANES.map((lane) => (
          <g key={lane.id}>
            <line
              className="diagram-life"
              x1={LANE_X[lane.id]}
              x2={LANE_X[lane.id]}
              y1={64}
              y2={height - 12}
            />
            <rect
              className="diagram-head"
              x={LANE_X[lane.id] - 66}
              y={8}
              width={132}
              height={52}
              rx="10"
            />
            <text className="diagram-lane" x={LANE_X[lane.id]} y={31} textAnchor="middle">
              {lane.label}
            </text>
            <text className="diagram-sub" x={LANE_X[lane.id]} y={49} textAnchor="middle">
              {lane.sub}
            </text>
          </g>
        ))}

        {ORDER_STEPS.map((step, i) => {
          const y = TOP + i * STEP + 14;
          const x1 = LANE_X[step.from];
          const x2 = LANE_X[step.to];
          const left = Math.min(x1, x2);
          const labelX = left + Math.abs(x2 - x1) / 2;
          const inset = x2 > x1 ? 6 : -6;
          return (
            <g key={i}>
              <text className="diagram-label" x={labelX} y={y - 9} textAnchor="middle">
                <tspan className="diagram-num">{i + 1}</tspan> {step.label}
              </text>
              <line
                className={step.reply ? "diagram-msg diagram-reply" : "diagram-msg"}
                x1={x1 + inset}
                x2={x2 - inset}
                y1={y}
                y2={y}
                markerEnd="url(#arrow)"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
