/** Five stars filled to the rating (fractions allowed, e.g. 4.3), mirrored for right-to-left pages. */
export function Stars({ value, size = 14, label }: { value: number; size?: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  const row = (cls: string) => (
    <span className={`flex ${cls}`} aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" className="shrink-0">
          <path d="m12 3.2 2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6l-5.3 2.9 1.1-5.9L3.4 9.5l6-.8L12 3.2Z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
  return (
    <span className="relative inline-flex align-middle" role={label ? "img" : undefined} aria-label={label}>
      {row("text-line")}
      <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: `${pct}%` }}>
        {row("text-amber-500")}
      </span>
    </span>
  );
}
