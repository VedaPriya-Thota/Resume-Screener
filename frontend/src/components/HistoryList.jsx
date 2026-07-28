function scoreColor(score) {
  if (score >= 75) return "text-signal-strong";
  if (score >= 50) return "text-signal-mid";
  return "text-signal-weak";
}

export default function HistoryList({ screenings, isLoading, error, onSelect }) {
  if (isLoading) {
    return <p className="font-mono text-sm text-ink/50">Loading history…</p>;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-signal-weak/40 bg-signal-weak/10 px-4 py-3 text-sm text-signal-weak">
        {error}
      </div>
    );
  }

  if (screenings.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line px-6 py-12 text-center">
        <p className="font-body text-sm text-ink/60">No screenings yet.</p>
        <p className="mt-1 font-mono text-xs text-ink/40">Run one from the Screen tab — it'll show up here.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-white/60 font-mono text-xs uppercase tracking-widest text-ink/50">
            <th className="px-4 py-3">Resume</th>
            <th className="px-4 py-3">Role</th>
            <th className="px-4 py-3">Fit score</th>
            <th className="px-4 py-3">ATS score</th>
            <th className="px-4 py-3">Date</th>
          </tr>
        </thead>
        <tbody>
          {screenings.map((s) => (
            <tr
              key={s.id}
              onClick={() => onSelect(s.id)}
              className="cursor-pointer border-b border-line bg-white/30 last:border-b-0 hover:bg-navy/5"
            >
              <td className="px-4 py-3 font-medium">{s.resume_filename}</td>
              <td className="px-4 py-3 text-ink/70">{s.job_title || "—"}</td>
              <td className={`px-4 py-3 font-mono font-semibold ${scoreColor(s.match_score)}`}>
                {s.match_score}
              </td>
              <td className={`px-4 py-3 font-mono font-semibold ${scoreColor(s.ats_score)}`}>
                {s.ats_score}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-ink/50">
                {new Date(s.created_at).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
