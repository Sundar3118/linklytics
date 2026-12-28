export function KpiSkeletonRow() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map((idx) => (
        <div
          key={idx}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-5"
        >
          <div className="h-3.5 w-24 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="mt-3 h-8 w-20 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="mt-2 h-3 w-32 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-slate-200 dark:divide-slate-800">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 px-5 py-3.5">
          <div className="space-y-1.5 flex-1">
            <div className="h-4 w-44 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-3 w-64 max-w-full rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
          </div>
          <div className="h-4 w-16 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="h-4 w-12 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
      ))}
    </div>
  );
}
