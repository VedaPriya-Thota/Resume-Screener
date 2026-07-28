import { useRef, useState } from "react";

export default function ScreenForm({ onSubmit, isSubmitting, error }) {
  const [file, setFile] = useState(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  function handleFiles(fileList) {
    const picked = fileList?.[0];
    if (picked && picked.type === "application/pdf") {
      setFile(picked);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!file || !jobDescription.trim()) return;
    onSubmit({ resumeFile: file, jobDescription, jobTitle });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="mb-2 block font-mono text-xs uppercase tracking-widest text-ink/60">
          01 — Resume (PDF)
        </label>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`cursor-pointer rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors ${
            isDragging ? "border-navy bg-navy/5" : "border-line bg-white/60"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          {file ? (
            <p className="font-mono text-sm text-ink">{file.name}</p>
          ) : (
            <>
              <p className="font-body text-sm text-ink/70">Drop a resume here, or click to choose a file</p>
              <p className="mt-1 font-mono text-xs text-ink/40">PDF only, up to 5MB</p>
            </>
          )}
        </div>
      </div>

      <div>
        <label className="mb-2 block font-mono text-xs uppercase tracking-widest text-ink/60">
          02 — Role title (optional)
        </label>
        <input
          type="text"
          value={jobTitle}
          onChange={(e) => setJobTitle(e.target.value)}
          placeholder="e.g. Full-Stack AI Developer"
          className="w-full rounded-lg border border-line bg-white/60 px-4 py-3 text-sm outline-none focus:border-navy"
        />
      </div>

      <div>
        <label className="mb-2 block font-mono text-xs uppercase tracking-widest text-ink/60">
          03 — Job description
        </label>
        <textarea
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          rows={8}
          placeholder="Paste the full job description here..."
          className="w-full rounded-lg border border-line bg-white/60 px-4 py-3 text-sm outline-none focus:border-navy"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-signal-weak/40 bg-signal-weak/10 px-4 py-3 text-sm text-signal-weak">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={!file || !jobDescription.trim() || isSubmitting}
        className="w-full rounded-lg bg-navy px-6 py-3 font-display text-sm font-semibold text-paper transition-colors hover:bg-navy-dark disabled:cursor-not-allowed disabled:opacity-40"
      >
        {isSubmitting ? "Screening…" : "Run screening"}
      </button>
    </form>
  );
}
