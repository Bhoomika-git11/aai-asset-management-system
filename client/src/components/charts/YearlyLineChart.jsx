import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
export default function YearlyLineChart({ data = [] }) {
  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div className="bg-navy-700 border border-slate-600 rounded-lg p-3 text-xs">
        <p className="text-white font-semibold mb-1">Year: {d.year}</p>
        <p className="text-cyan-400">Assets: {d.count}</p>
        <p className="text-emerald-400">Cost: ₹{(d.totalCost || 0).toLocaleString('en-IN')}</p>
      </div>
    );
  };
  return (
    <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Asset Purchases Year-wise</h3>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={data}>
          <defs><linearGradient id="colorPurchases" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} /><stop offset="95%" stopColor="#06b6d4" stopOpacity={0} /></linearGradient></defs>
          <XAxis dataKey="year" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Area type="monotone" dataKey="count" stroke="#06b6d4" strokeWidth={2} fill="url(#colorPurchases)" animationDuration={1500} dot={{ fill: '#06b6d4', r: 4, strokeWidth: 0 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
