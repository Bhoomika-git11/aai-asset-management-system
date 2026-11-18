import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const COLORS = ['#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#6366f1'];

export default function CategoryPieChart({ data = [] }) {
  const renderLabel = ({ name, percent }) => percent > 0.05 ? `${(percent * 100).toFixed(0)}%` : '';

  return (
    <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Assets by Category</h3>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" outerRadius={100} dataKey="value" nameKey="name" label={renderLabel} labelLine={false} animationBegin={0} animationDuration={1200}>
            {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Pie>
          <Tooltip contentStyle={{ background: '#162340', border: '1px solid #334155', borderRadius: 8, color: '#e2e8f0', fontSize: 12 }} />
          <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
