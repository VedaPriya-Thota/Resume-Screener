import { useState } from "react";
import ScoreDial from "./ScoreDial";
import ATSPanel from "./ATSPanel";

function MatchedSkillPill({ skill, evidence, isExpanded, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
        isExpanded
          ? "border-signal-strong bg-signal-strong text-white"
          : "border-signal-strong/40 bg-signal-strong/10 text-signal-strong hover:bg-signal-strong/20"
      }`}
      title={evidence}
    >
      {skill}
    </button>
  );
}

function MissingSkillPill({ label }) {
  return (
    <span className="rounded-full border border-signal-weak/40 bg-signal-weak/10 px-3 py-1 font-mono text-xs text-signal-weak">
      {label}
    </span>
  );
}

export default function ResultCard({ result }) {
  const [expandedSkill, setExpandedSkill] = useState(null);

  return (
    <div className="rounded-xl border border-line bg-white/70 p-8">
      <div className="flex flex-col items-center gap-6 border-b border-line pb-8 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink/50">
            {result.job_title || "Screening result"}
          </p>
          <p className="mt-1 font-display text-lg font-semibold">{result.resume_filename}</p>
          <p className="mt-1 font-mono text-[11px] text-ink/40">
            Screened by {result.recruiter_name} · {new Date(result.created_at).toLocaleString()}
          </p>
          <p className="mt-2 font-mono text-[11px] text-ink/40">
            Two independent signals — JD fit is AI-scored, ATS parseability is rule-based.
          </p>
        </div>
        <div className="flex items-start gap-6">
          <ScoreDial score={result.match_score} />
        </div>
      </div>

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <div>
          <h3 className="mb-3 font-mono text-xs uppercase tracking-widest text-ink/50">
            Matched skills ({result.matched_skills.length}) · click for evidence
          </h3>
          <div className="flex flex-wrap gap-2">
            {result.matched_skills.length === 0 && (
              <p className="text-sm text-ink/40">No clear overlap found.</p>
            )}
            {result.matched_skills.map((m) => (
              <MatchedSkillPill
                key={m.skill}
                skill={m.skill}
                evidence={m.evidence}
                isExpanded={expandedSkill === m.skill}
                onToggle={() => setExpandedSkill(expandedSkill === m.skill ? null : m.skill)}
              />
            ))}
          </div>
          {expandedSkill && (
            <div className="mt-3 rounded-lg border border-signal-strong/30 bg-signal-strong/5 px-4 py-3">
              <p className="font-mono text-[11px] uppercase tracking-widest text-signal-strong/70">
                Evidence for "{expandedSkill}"
              </p>
              <p className="mt-1 text-sm italic text-ink/80">
                "{result.matched_skills.find((m) => m.skill === expandedSkill)?.evidence}"
              </p>
            </div>
          )}
        </div>
        <div>
          <h3 className="mb-3 font-mono text-xs uppercase tracking-widest text-ink/50">
            Missing skills ({result.missing_skills.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {result.missing_skills.length === 0 && (
              <p className="text-sm text-ink/40">No obvious gaps found.</p>
            )}
            {result.missing_skills.map((skill) => (
              <MissingSkillPill key={skill} label={skill} />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="mb-2 font-mono text-xs uppercase tracking-widest text-ink/50">Reasoning</h3>
        <p className="text-sm leading-relaxed text-ink/80">{result.reasoning}</p>
      </div>

      <div className="mt-6 rounded-lg bg-navy/5 px-4 py-3">
        <h3 className="mb-1 font-mono text-xs uppercase tracking-widest text-navy">Recommendation</h3>
        <p className="text-sm font-medium text-ink">{result.recommendation}</p>
      </div>

      <div className="mt-8 border-t border-line pt-8">
        <ATSPanel score={result.ats_score} checks={result.ats_checks} />
      </div>
    </div>
  );
}
