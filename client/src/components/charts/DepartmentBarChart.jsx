import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
export default function DepartmentBarChart({ data = [] }) {
  return (
    <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Assets by Department</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
          <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={120} />
          <Tooltip contentStyle={{ background: '#162340', border: '1px solid #334155', borderRadius: 8, color: '#e2e8f0', fontSize: 12 }} />
          <Bar dataKey="value" fill="#06b6d4" radius={[0, 4, 4, 0]} animationDuration={1200} barSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
