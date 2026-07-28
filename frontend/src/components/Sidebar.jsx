function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8 flex-shrink-0" aria-hidden="true">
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

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "◧" },
  { id: "screen", label: "New Screening", icon: "＋" },
  { id: "history", label: "History", icon: "≡" },
];

export default function Sidebar({ view, onNavigate, user, onLogout }) {
  const initial = user?.name?.trim()?.[0]?.toUpperCase() || "?";

  return (
    <aside className="flex h-full w-60 flex-shrink-0 flex-col border-r border-line bg-white/40 px-4 py-6">
      <div className="mb-8 flex items-center gap-2.5 px-2">
        <LogoMark />
        <div>
          <p className="font-display text-sm font-semibold leading-tight">Resume Screener</p>
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink/40">for recruiters</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
              view === item.id
                ? "bg-navy text-paper"
                : "text-ink/60 hover:bg-navy/5 hover:text-ink"
            }`}
          >
            <span className="w-4 text-center font-mono text-xs opacity-70">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mt-auto space-y-3">
        <div className="rounded-lg border border-line bg-white/60 px-3 py-3">
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink/40">Signals</p>
          <p className="mt-1 text-xs leading-relaxed text-ink/60">
            Fit score is AI-generated. ATS score is rule-based. They're scored independently.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-lg border border-line bg-white/60 px-3 py-2.5">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-navy font-mono text-xs font-semibold text-paper">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
            <p className="truncate font-mono text-[10px] text-ink/40">{user?.email}</p>
          </div>
          <button
            onClick={onLogout}
            title="Log out"
            className="flex-shrink-0 rounded-md px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-ink/40 hover:bg-signal-weak/10 hover:text-signal-weak"
          >
            Exit
          </button>
        </div>
      </div>
    </aside>
  );
}
