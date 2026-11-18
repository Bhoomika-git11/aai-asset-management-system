import { motion } from 'framer-motion';
import { getGreeting } from '../../utils/formatters';
import { Shield, AlertTriangle, Brain } from 'lucide-react';

export default function HeroGreeting({ user, stats }) {
  const greeting = getGreeting();
  const alerts = [];
  if (stats?.under_repair > 0) alerts.push(`${stats.under_repair} Assets Under Repair`);
  if (stats?.warranty_expiring > 0) alerts.push(`${stats.warranty_expiring} Warranties Expiring`);
  alerts.push('AI Intelligence Ready');
  const allHealthy = !stats?.under_repair && !stats?.warranty_expiring;

  return (
    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
      <h1 className="text-2xl font-bold text-white">
        {greeting}, <span className="bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">{user?.full_name || 'Admin'}</span>
      </h1>
      <div className="flex items-center gap-4 mt-2">
        {allHealthy && <span className="flex items-center gap-1.5 text-sm text-emerald-400"><Shield className="w-4 h-4" />All Systems Operational</span>}
        {alerts.map((a, i) => (
          <span key={i} className="flex items-center gap-1.5 text-xs text-slate-400">
            {a.includes('Repair') || a.includes('Expiring') ? <AlertTriangle className="w-3 h-3 text-amber-400" /> : <Brain className="w-3 h-3 text-cyan-400" />}
            {a}
          </span>
        ))}
      </div>
    </motion.div>
  );
}
