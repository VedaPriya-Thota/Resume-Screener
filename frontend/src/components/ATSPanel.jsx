function scoreTone(score) {
  if (score >= 80) return { text: "text-signal-strong", bar: "bg-signal-strong" };
  if (score >= 50) return { text: "text-signal-mid", bar: "bg-signal-mid" };
  return { text: "text-signal-weak", bar: "bg-signal-weak" };
}

export default function ATSPanel({ score, checks }) {
  const tone = scoreTone(score);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-mono text-xs uppercase tracking-widest text-ink/50">
            ATS parseability score
          </h3>
          <p className="mt-1 text-xs text-ink/40">
            Structural check — would a real ATS read this file correctly? Independent of JD fit above.
          </p>
        </div>
        <span className={`font-mono text-2xl font-medium ${tone.text}`}>{score}</span>
      </div>

      <div className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-line">
        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${score}%` }} />
      </div>

      <ul className="space-y-2">
        {checks.map((check) => (
          <li key={check.name} className="flex items-start gap-3 text-sm">
            <span
              className={`mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                check.passed ? "bg-signal-strong/15 text-signal-strong" : "bg-signal-weak/15 text-signal-weak"
              }`}
            >
              {check.passed ? "✓" : "✗"}
            </span>
            <div>
              <p className="font-medium text-ink">{check.name}</p>
              <p className="text-ink/60">{check.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
