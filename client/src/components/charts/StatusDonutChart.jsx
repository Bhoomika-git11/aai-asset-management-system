import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
const STATUS_COLORS = { Available: '#10b981', Assigned: '#06b6d4', 'Under Repair': '#f59e0b', Disposed: '#ef4444', 'In Storage': '#64748b' };
export default function StatusDonutChart({ data = [] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Asset Status Distribution</h3>
      <div className="relative">
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={70} outerRadius={100} dataKey="value" nameKey="name" animationDuration={1200}>
              {data.map((entry, i) => <Cell key={i} fill={STATUS_COLORS[entry.name] || '#64748b'} />)}
            </Pie>
            <Tooltip contentStyle={{ background: '#162340', border: '1px solid #334155', borderRadius: 8, color: '#e2e8f0', fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-3xl font-bold text-white font-mono">{total.toLocaleString('en-IN')}</span>
          <span className="text-xs text-slate-400">Total</span>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-3 mt-2">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-1.5 text-xs text-slate-400">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[d.name] || '#64748b' }} />
            {d.name}: {d.value}
          </div>
        ))}
      </div>
    </div>
  );
}
