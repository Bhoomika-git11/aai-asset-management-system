import { motion } from 'framer-motion';
export default function HealthGauge({ score = 0, size = 160 }) {
  const radius = 60;
  const circumference = Math.PI * radius;
  const progress = (Math.min(Math.max(score, 0), 100) / 100) * circumference;
  const color = score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#ef4444';
  const label = score >= 70 ? 'Healthy' : score >= 40 ? 'Fair' : 'Critical';
  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size / 2 + 20} viewBox="0 0 160 100">
        <path d="M 10 90 A 60 60 0 0 1 150 90" fill="none" stroke="#1e293b" strokeWidth="12" strokeLinecap="round" />
        <motion.path d="M 10 90 A 60 60 0 0 1 150 90" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={circumference} initial={{ strokeDashoffset: circumference }} animate={{ strokeDashoffset: circumference - progress }} transition={{ duration: 1.5, ease: 'easeOut' }} />
        <text x="80" y="78" textAnchor="middle" className="text-2xl font-bold" fill="white" style={{ fontFamily: 'JetBrains Mono', fontSize: 28 }}>{score}</text>
        <text x="80" y="95" textAnchor="middle" fill="#94a3b8" style={{ fontSize: 10 }}>{label}</text>
      </svg>
    </div>
  );
}
