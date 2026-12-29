export default function TableSkeleton({ rows = 5, cols = 6, dark }) {
  const bar = dark ? "bg-white/10" : "bg-zinc-200";
  return (
    <div
      role="status"
      aria-label="Memuat tabel"
      className="animate-pulse space-y-3"
    >
      {Array.from({ length: rows }, (_, r) => (
        <div
          key={r}
          className="grid gap-3"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }, (_, c) => (
            <div key={c} className={`h-4 rounded ${bar}`} />
          ))}
        </div>
      ))}
    </div>
  );
}
