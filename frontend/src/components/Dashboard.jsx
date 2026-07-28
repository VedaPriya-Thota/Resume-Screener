function scoreTone(score) {
  if (score >= 75) return "text-signal-strong";
  if (score >= 50) return "text-signal-mid";
  return "text-signal-weak";
}

function StatCard({ label, value, sublabel }) {
  return (
    <div className="rounded-xl border border-line bg-white/60 p-5">
      <p className="font-mono text-[11px] uppercase tracking-widest text-ink/50">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold text-ink">{value}</p>
      {sublabel && <p className="mt-1 text-xs text-ink/50">{sublabel}</p>}
    </div>
  );
}

export default function Dashboard({ screenings, isLoading, onNewScreening, onSelect }) {
  const total = screenings.length;
  const avgFit = total ? Math.round(screenings.reduce((sum, s) => sum + s.match_score, 0) / total) : null;
  const avgAts = total ? Math.round(screenings.reduce((sum, s) => sum + s.ats_score, 0) / total) : null;
  const strongFits = screenings.filter((s) => s.match_score >= 75).length;

  if (isLoading) {
    return <p className="font-mono text-sm text-ink/50">Loading…</p>;
  }

  if (total === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line px-8 py-16 text-center">
        <p className="font-display text-lg font-semibold text-ink">No screenings yet</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-ink/60">
          Run your first resume against a job description to start building your screening history.
        </p>
        <button
          onClick={onNewScreening}
          className="mt-5 rounded-lg bg-navy px-5 py-2.5 font-display text-sm font-semibold text-paper hover:bg-navy-dark"
        >
          Run a screening
        </button>
      </div>
    );
  }

  const recent = screenings.slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Total screenings" value={total} />
        <StatCard label="Avg fit score" value={avgFit} sublabel="/ 100" />
        <StatCard label="Avg ATS score" value={avgAts} sublabel="/ 100" />
        <StatCard label="Strong fits" value={strongFits} sublabel="score ≥ 75" />
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-widest text-ink/50">Recent screenings</h2>
          <button onClick={onNewScreening} className="font-mono text-xs text-navy hover:underline">
            + New screening
          </button>
        </div>
        <div className="overflow-hidden rounded-xl border border-line">
          {recent.map((s) => (
            <button
              key={s.id}
              onClick={() => onSelect(s.id)}
              className="flex w-full items-center justify-between border-b border-line bg-white/40 px-4 py-3 text-left last:border-b-0 hover:bg-navy/5"
            >
              <div>
                <p className="text-sm font-medium text-ink">{s.resume_filename}</p>
                <p className="text-xs text-ink/50">{s.job_title || "No role title"}</p>
              </div>
              <div className="flex gap-4 font-mono text-sm">
                <span className={scoreTone(s.match_score)}>{s.match_score} fit</span>
                <span className={scoreTone(s.ats_score)}>{s.ats_score} ats</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
