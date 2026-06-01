export default function AdminLoading() {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-[color:var(--surface)] p-6">
        <div className="h-5 w-40 animate-pulse rounded bg-white/10" />
        <div className="mt-3 h-4 w-64 animate-pulse rounded bg-white/10" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border bg-[color:var(--surface)] p-6">
          <div className="h-4 w-28 animate-pulse rounded bg-white/10" />
          <div className="mt-4 h-10 w-24 animate-pulse rounded-xl bg-white/10" />
        </div>
        <div className="rounded-2xl border bg-[color:var(--surface)] p-6">
          <div className="h-4 w-28 animate-pulse rounded bg-white/10" />
          <div className="mt-4 h-10 w-24 animate-pulse rounded-xl bg-white/10" />
        </div>
      </div>
    </div>
  );
}
