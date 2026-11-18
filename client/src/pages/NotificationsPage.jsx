import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bell, CheckCheck, AlertTriangle, Wrench, Package, Clock, Shield, UserCheck, FileText } from 'lucide-react';
import api from '../services/api';
import { LoadingFull } from '../components/common/LoadingState';
import { formatRelativeTime } from '../utils/formatters';

const typeIcons = {
  warranty_expiry: AlertTriangle,
  maintenance_due: Wrench,
  new_request: FileText,
  low_stock: Package,
  approval_pending: Clock,
  asset_assigned: UserCheck,
  repair_complete: Wrench,
};

const typeColors = {
  warranty_expiry: 'text-amber-400 bg-amber-500/15',
  maintenance_due: 'text-blue-400 bg-blue-500/15',
  new_request: 'text-cyan-400 bg-cyan-500/15',
  low_stock: 'text-red-400 bg-red-500/15',
  approval_pending: 'text-purple-400 bg-purple-500/15',
  asset_assigned: 'text-emerald-400 bg-emerald-500/15',
  repair_complete: 'text-emerald-400 bg-emerald-500/15',
};

export default function NotificationsPage() {
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    api.get('/notifications').then(res => {
      setNotifications(res.data?.notifications || res.notifications || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all', {});
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
    } catch (err) { console.error(err); }
  };

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`, {});
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
    } catch (err) { console.error(err); }
  };

  if (loading) return <LoadingFull message="Loading notifications..." />;

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Notifications</h1>
          <p className="text-sm text-slate-400 mt-1">{unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}</p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="flex items-center gap-2 px-4 py-2 bg-navy-800 border border-slate-700/50 rounded-lg text-sm text-slate-400 hover:text-white transition-colors">
            <CheckCheck className="w-4 h-4" />Mark all as read
          </button>
        )}
      </motion.div>

      <div className="space-y-2">
        {notifications.length === 0 && <p className="text-slate-500 text-center py-12">No notifications</p>}
        {notifications.map((n, i) => {
          const Icon = typeIcons[n.type] || Bell;
          const colorClass = typeColors[n.type] || 'text-slate-400 bg-slate-500/15';
          const [textColor, bgColor] = colorClass.split(' ');
          return (
            <motion.div key={n.id || i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} onClick={() => !n.is_read && markRead(n.id)} className={`flex items-start gap-4 p-4 rounded-xl border transition-colors cursor-pointer ${n.is_read ? 'bg-navy-800/50 border-slate-700/30' : 'bg-navy-800 border-slate-700/50 hover:border-cyan-500/30'}`}>
              <div className={`w-9 h-9 rounded-lg ${bgColor} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`w-4 h-4 ${textColor}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className={`text-sm font-medium ${n.is_read ? 'text-slate-400' : 'text-white'}`}>{n.title}</h3>
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-cyan-400 flex-shrink-0" />}
                </div>
                <p className={`text-xs mt-0.5 ${n.is_read ? 'text-slate-500' : 'text-slate-400'}`}>{n.message}</p>
                <p className="text-[10px] text-slate-500 mt-1">{formatRelativeTime(n.created_at)}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
