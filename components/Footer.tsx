export default function Footer() {
  return (
    <footer className="relative z-10 border-t border-ink-100/10 px-4 py-10 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 text-xs uppercase tracking-[0.22em] text-ink-200/55 sm:flex-row sm:items-center">
        <span>© 2026 — Nathan Delestre</span>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span>Designed &amp; built in Paris</span>
          <span className="hidden h-3 w-px bg-ink-100/15 sm:inline-block" />
          <span>Set in Syne &amp; Manrope</span>
          <span className="hidden h-3 w-px bg-ink-100/15 sm:inline-block" />
          <span>v.05 — 2026.04</span>
        </div>

        <a
          href="#top"
          className="link-line text-ink-100/70 transition-colors hover:text-accent"
        >
          Back to top ↑
        </a>
      </div>
    </footer>
  );
}
