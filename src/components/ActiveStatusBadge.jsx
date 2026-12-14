export function ActiveStatusBadge({ label = "ACTIVE" }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/90 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-emerald-700 shadow-[0_0_10px_rgba(16,185,129,0.4)] dark:border-emerald-400/80 dark:bg-emerald-500/20 dark:text-emerald-300 dark:shadow-[0_0_14px_rgba(52,211,153,0.6)]">
      <span
        aria-hidden="true"
        className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] dark:bg-emerald-400 dark:shadow-[0_0_10px_#34d399]"
      />
      {label}
    </span>
  );
}
