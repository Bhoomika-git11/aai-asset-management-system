import { motion } from 'framer-motion';
import { ShoppingCart, UserCheck, Wrench, RotateCcw, ArrowRightLeft, Trash2, Settings, Activity } from 'lucide-react';
import { formatDate } from '../../utils/formatters';

const eventIcons = {
  purchased: { icon: ShoppingCart, color: 'text-emerald-400', bg: 'bg-emerald-500/20' },
  assigned: { icon: UserCheck, color: 'text-cyan-400', bg: 'bg-cyan-500/20' },
  returned: { icon: RotateCcw, color: 'text-amber-400', bg: 'bg-amber-500/20' },
  repaired: { icon: Wrench, color: 'text-orange-400', bg: 'bg-orange-500/20' },
  maintained: { icon: Settings, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  transferred: { icon: ArrowRightLeft, color: 'text-purple-400', bg: 'bg-purple-500/20' },
  disposed: { icon: Trash2, color: 'text-red-400', bg: 'bg-red-500/20' },
  status_change: { icon: Activity, color: 'text-slate-400', bg: 'bg-slate-500/20' },
};

export default function AssetLifecycleTimeline({ events = [] }) {
  if (!events.length) return <p className="text-slate-500 text-sm">No history recorded</p>;
  return (
    <div className="space-y-0">
      {events.map((event, i) => {
        const config = eventIcons[event.event_type] || eventIcons.status_change;
        const Icon = config.icon;
        return (
          <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full ${config.bg} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`w-4 h-4 ${config.color}`} />
              </div>
              {i < events.length - 1 && <div className="w-px flex-1 bg-slate-700/50 my-1" />}
            </div>
            <div className="pb-4">
              <p className="text-sm text-white capitalize">{event.event_type?.replace(/_/g, ' ')}</p>
              <p className="text-xs text-slate-400 mt-0.5">{event.description}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">{formatDate(event.created_at)}</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
