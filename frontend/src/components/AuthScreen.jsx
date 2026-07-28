import { useState } from "react";
import { login, signup } from "../api/client";

function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-10 w-10" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#243559" />
      <path
        d="M9 20.5 L13 12 L16.5 18.5 L19 13.5 L23 20.5"
        stroke="#F3F4EF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const data = mode === "login" ? await login({ email, password }) : await signup({ email, password, name });
      onAuthenticated(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex h-screen items-center justify-center bg-paper px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <LogoMark />
          <p className="mt-3 font-display text-lg font-semibold">Resume Screener</p>
          <p className="font-mono text-xs text-ink/40">AI-assisted fit scoring for recruiters</p>
        </div>

        <div className="rounded-xl border border-line bg-white/70 p-6">
          <div className="mb-5 flex rounded-full border border-line bg-white/60 p-1">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`flex-1 rounded-full py-1.5 font-mono text-xs uppercase tracking-widest transition-colors ${
                mode === "login" ? "bg-navy text-paper" : "text-ink/50"
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`flex-1 rounded-full py-1.5 font-mono text-xs uppercase tracking-widest transition-colors ${
                mode === "signup" ? "bg-navy text-paper" : "text-ink/50"
              }`}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <input
                type="text"
                required
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-line bg-white/60 px-4 py-2.5 text-sm outline-none focus:border-navy"
              />
            )}
            <input
              type="email"
              required
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-line bg-white/60 px-4 py-2.5 text-sm outline-none focus:border-navy"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder={mode === "signup" ? "Password (min 8 characters)" : "Password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-line bg-white/60 px-4 py-2.5 text-sm outline-none focus:border-navy"
            />

            {error && (
              <div className="rounded-lg border border-signal-weak/40 bg-signal-weak/10 px-3 py-2 text-xs text-signal-weak">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-navy px-4 py-2.5 font-display text-sm font-semibold text-paper hover:bg-navy-dark disabled:opacity-40"
            >
              {isSubmitting ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center font-mono text-[11px] text-ink/40">
          Each recruiter's screening history is private to their account.
        </p>
      </div>
    </div>
  );
}
