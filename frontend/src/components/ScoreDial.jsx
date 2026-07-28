const CX = 100;
const CY = 100;
const R = 80;

function polar(radius, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + radius * Math.cos(rad),
    y: CY - radius * Math.sin(rad),
  };
}

function scoreToAngle(score) {
  return 180 - (Math.max(0, Math.min(100, score)) / 100) * 180;
}

function bandColor(score) {
  if (score >= 75) return "#2F8F5B";
  if (score >= 50) return "#D99A2B";
  return "#C4453A";
}

function bandLabel(score) {
  if (score >= 75) return "Strong signal";
  if (score >= 50) return "Partial signal";
  return "Weak signal";
}

export default function ScoreDial({ score }) {
  const color = bandColor(score);
  const needleAngle = scoreToAngle(score);
  const needleTip = polar(R - 14, needleAngle);
  const ticks = Array.from({ length: 11 }, (_, i) => i * 10);

  const arcStart = polar(R, 180);
  const arcEnd = polar(R, 0);

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 115" className="w-64">
        {/* base arc */}
        <path
          d={`M ${arcStart.x} ${arcStart.y} A ${R} ${R} 0 0 1 ${arcEnd.x} ${arcEnd.y}`}
          fill="none"
          stroke="#DAD8CD"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* filled arc up to score */}
        <path
          d={`M ${arcStart.x} ${arcStart.y} A ${R} ${R} 0 0 1 ${polar(R, needleAngle).x} ${polar(R, needleAngle).y}`}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* tick marks every 10 */}
        {ticks.map((t) => {
          const angle = scoreToAngle(t);
          const inner = polar(R - 16, angle);
          const outer = polar(R - 6, angle);
          return (
            <line
              key={t}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="#1B1F2A"
              strokeOpacity="0.25"
              strokeWidth="2"
            />
          );
        })}
        {/* needle */}
        <line x1={CX} y1={CY} x2={needleTip.x} y2={needleTip.y} stroke="#1B1F2A" strokeWidth="3" strokeLinecap="round" />
        <circle cx={CX} cy={CY} r="5" fill="#1B1F2A" />
      </svg>

      <div className="-mt-2 flex flex-col items-center">
        <span className="font-mono text-4xl font-medium" style={{ color }}>
          {score}
        </span>
        <span className="font-mono text-[11px] uppercase tracking-widest text-ink/50">
          {bandLabel(score)} · /100
        </span>
      </div>
    </div>
  );
}
