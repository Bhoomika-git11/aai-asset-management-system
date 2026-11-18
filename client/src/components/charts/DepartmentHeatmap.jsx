import { useState } from 'react';
export default function DepartmentHeatmap({ data }) {
  const [tooltip, setTooltip] = useState(null);
  if (!data || !data.departments) return null;
  const departments = data.departments || [];
  const categories = data.categories || [];
  const matrix = data.matrix || data.data || [];
  const maxVal = Math.max(1, ...matrix.flat());
  const getColor = (val) => {
    if (val === 0) return 'bg-navy-700/50';
    const intensity = Math.min(val / maxVal, 1);
    if (intensity < 0.25) return 'bg-cyan-900/40';
    if (intensity < 0.5) return 'bg-cyan-800/50';
    if (intensity < 0.75) return 'bg-cyan-700/60';
    return 'bg-cyan-500/70';
  };
  return (
    <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Department × Category Heatmap</h3>
      <div className="overflow-x-auto">
        <div className="min-w-[500px]">
          <div className="grid gap-0.5" style={{ gridTemplateColumns: `100px repeat(${categories.length}, 1fr)` }}>
            <div />
            {categories.map((c, i) => <div key={i} className="text-[9px] text-slate-400 text-center truncate px-0.5" title={c}>{c.split(' ')[0]}</div>)}
            {departments.map((dept, di) => (
              <>
                <div key={`d-${di}`} className="text-[10px] text-slate-400 flex items-center truncate pr-1">{dept}</div>
                {(matrix[di] || []).map((val, ci) => (
                  <div key={`${di}-${ci}`} className={`h-7 rounded-sm ${getColor(val)} flex items-center justify-center cursor-default transition-colors hover:ring-1 hover:ring-cyan-400/50`} title={`${dept} / ${categories[ci]}: ${val}`}>
                    <span className="text-[9px] text-slate-300 font-mono">{val || ''}</span>
                  </div>
                ))}
              </>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
