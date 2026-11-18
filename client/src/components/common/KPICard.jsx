import { motion } from 'framer-motion';
import AnimatedCounter from './AnimatedCounter';

const accentMap = {
  cyan:    { rgb: '0,229,204', hex: '#00e5cc' },
  emerald: { rgb: '34,197,94', hex: '#22c55e' },
  green:   { rgb: '34,197,94', hex: '#22c55e' },
  blue:    { rgb: '59,130,246', hex: '#3b82f6' },
  amber:   { rgb: '245,158,11', hex: '#f59e0b' },
  red:     { rgb: '239,68,68', hex: '#ef4444' },
};

export default function KPICard({ title, value, icon: Icon, trend, trendValue, color = 'cyan', prefix = '', suffix = '', index = 0 }) {
  const c = accentMap[color] || accentMap.cyan;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.08 }}
      className="card-kpi p-5 cursor-default"
      style={{
        borderTop: `2px solid ${c.hex}`,
        background: `linear-gradient(180deg, #0f1629 0%, rgba(${c.rgb},0.04) 100%)`,
        boxShadow: 'none',
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.02)'; e.currentTarget.style.boxShadow = `0 4px 20px rgba(${c.rgb},0.15)`; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = 'none'; }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: `rgba(${c.rgb},0.15)` }}>
          {Icon && <Icon className="w-4 h-4" style={{ color: c.hex }} />}
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-mono font-semibold ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {trend >= 0 ? '▲' : '▼'} {trendValue != null ? trendValue : Math.abs(trend)}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold text-white mb-1">
        <AnimatedCounter value={value} prefix={prefix} suffix={suffix} />
      </div>
      <p className="label-small" style={{ color: 'rgba(255,255,255,0.45)' }}>{title}</p>
    </motion.div>
  );
}
