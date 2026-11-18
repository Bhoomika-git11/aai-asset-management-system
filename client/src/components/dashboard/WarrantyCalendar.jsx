import { AlertTriangle, Clock } from 'lucide-react';
import { formatDate } from '../../utils/formatters';

export default function WarrantyCalendar({ assets = [] }) {
  const now = new Date();
  const getDaysLeft = (d) => Math.ceil((new Date(d) - now) / 86400000);
  const getUrgency = (days) => days <= 7 ? 'text-red-400 bg-red-500/10' : days <= 30 ? 'text-amber-400 bg-amber-500/10' : 'text-emerald-400 bg-emerald-500/10';

  return (
    <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2"><Clock className="w-4 h-4 text-amber-400" />Warranty Expiring Soon</h3>
      <div className="space-y-2 max-h-80 overflow-y-auto">
        {assets.length === 0 && <p className="text-sm text-slate-500">No upcoming expirations</p>}
        {assets.slice(0, 10).map((a, i) => {
          const days = getDaysLeft(a.warranty_expiry);
          return (
            <div key={i} className="flex items-center justify-between py-2 px-3 rounded-lg bg-navy-700/30">
              <div>
                <p className="text-xs text-white">{a.asset_name || a.asset_id}</p>
                <p className="text-[10px] text-slate-500">{formatDate(a.warranty_expiry)}</p>
              </div>
              <span className={`text-[10px] font-mono font-semibold px-2 py-1 rounded-full ${getUrgency(days)}`}>
                {days}d left
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
