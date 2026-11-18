export function LoadingFull({ message = 'Synchronizing Asset Intelligence...' }) {
  return (
    <div className="flex flex-col items-center justify-center h-96 gap-4">
      <div className="flex gap-1.5">
        <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
      <p className="text-sm text-slate-400 animate-pulse">{message}</p>
    </div>
  );
}

export function LoadingInline({ text = 'Loading...' }) {
  return (
    <div className="flex items-center gap-2 text-slate-400 text-sm">
      <div className="w-4 h-4 border-2 border-slate-600 border-t-cyan-400 rounded-full animate-spin" />
      {text}
    </div>
  );
}

export function SkeletonCard() {
  return <div className="bg-navy-800 rounded-xl border border-slate-700/50 p-5 animate-pulse"><div className="h-4 bg-slate-700/30 rounded w-1/3 mb-3" /><div className="h-8 bg-slate-700/30 rounded w-1/2 mb-2" /><div className="h-3 bg-slate-700/30 rounded w-1/4" /></div>;
}
