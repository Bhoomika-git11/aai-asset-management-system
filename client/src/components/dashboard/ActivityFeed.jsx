import { Activity, Package, UserPlus, FileText, Shield, Settings } from 'lucide-react';
import { formatRelativeTime } from '../../utils/formatters';

const actionIcons = {
  asset_created: Package, asset_updated: Package, asset_assigned: Package,
  employee_created: UserPlus, request_created: FileText, request_approved: FileText,
  login: Shield, report_generated: FileText, password_changed: Settings,
};

export default function ActivityFeed({ activities = [] }) {
  return (
    <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Recent Activity</h3>
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {activities.length === 0 && <p className="text-sm text-slate-500">No recent activity</p>}
        {activities.map((a, i) => {
          const Icon = actionIcons[a.action] || Activity;
          return (
            <div key={i} className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-navy-700 flex items-center justify-center flex-shrink-0">
                <Icon className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-300 truncate">{a.action?.replace(/_/g, ' ')} — {a.details || a.entity_type}</p>
                <p className="text-[10px] text-slate-500">{a.user_email} · {formatRelativeTime(a.created_at)}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
