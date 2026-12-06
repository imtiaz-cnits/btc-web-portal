export default function AdminNoticesLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-slate-200 rounded-lg" />
          <div className="h-4 w-72 bg-slate-100 rounded-lg" />
        </div>
        <div className="h-10 w-32 bg-emerald-100 rounded-xl" />
      </div>
      <div className="flex gap-3 border-b border-slate-200 pb-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-7 w-24 bg-slate-200 rounded-lg" />
        ))}
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-12 w-full bg-slate-100 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
