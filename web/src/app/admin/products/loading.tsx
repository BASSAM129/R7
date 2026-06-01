export default function AdminProductsLoading() {
  return (
    <div className="rounded-2xl border bg-[color:var(--surface)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="h-4 w-24 animate-pulse rounded bg-white/10" />
          <div className="mt-2 h-3 w-64 animate-pulse rounded bg-white/10" />
        </div>
        <div className="h-10 w-28 animate-pulse rounded-xl bg-white/10" />
      </div>
      <div className="mt-6 space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-12 w-full animate-pulse rounded-xl bg-white/5" />
        ))}
      </div>
    </div>
  );
}
