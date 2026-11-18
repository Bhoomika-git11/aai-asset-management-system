import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Package, Activity, CheckCircle, UserCheck, Wrench, Trash2, AlertTriangle, IndianRupee, Clock, XCircle, FileText } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import KPICard from '../components/common/KPICard';
import { LoadingFull } from '../components/common/LoadingState';
import HeroGreeting from '../components/dashboard/HeroGreeting';
import CategoryPieChart from '../components/charts/CategoryPieChart';
import DepartmentBarChart from '../components/charts/DepartmentBarChart';
import { formatDate } from '../utils/formatters';

const statusIcons = {
  pending: Clock,
  approved: CheckCircle,
  rejected: XCircle,
};

const statusColors = {
  pending: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  approved: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  rejected: 'text-red-400 bg-red-500/10 border-red-500/20',
};

export default function ManagerDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});
  const [categoryData, setCategoryData] = useState([]);
  const [deptData, setDeptData] = useState([]);
  const [myRequests, setMyRequests] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/stats'),
      api.get('/dashboard/category-distribution'),
      api.get('/dashboard/department-distribution'),
      api.get('/approvals'), // Will automatically return only the manager's requests
    ]).then(([s, c, d, r]) => {
      setStats(s.data || s);
      setCategoryData(c.data || []);
      setDeptData(d.data || []);
      setMyRequests(r.data || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingFull />;

  const kpis = [
    { title: 'Total Assets', value: stats.total || 0, icon: Package, color: 'cyan' },
    { title: 'Active Assets', value: (stats.total || 0) - (stats.disposed || 0), icon: Activity, color: 'emerald' },
    { title: 'Available', value: stats.available || 0, icon: CheckCircle, color: 'green' },
    { title: 'Assigned', value: stats.assigned || 0, icon: UserCheck, color: 'blue' },
  ];

  const pendingRequests = myRequests.filter(r => r.status === 'pending');
  const approvedRequests = myRequests.filter(r => r.status === 'approved');
  const rejectedRequests = myRequests.filter(r => r.status === 'rejected');

  const renderRequestCard = (req) => {
    return (
      <div key={req.id} className="p-3.5 bg-navy-800/40 border border-slate-700/20 rounded-xl space-y-2 hover:border-slate-600/30 transition-all shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-200 capitalize">
            {req.request_type === 'import_batch' ? 'Bulk Import' : req.request_type?.replace(/_/g, ' ')}
          </span>
          <span className="font-mono text-[9px] text-cyan-400 font-bold bg-cyan-500/10 px-1.5 py-0.5 rounded">
            #{req.id}
          </span>
        </div>

        <div className="text-[11px] text-slate-400">
          {req.request_type === 'new_asset' ? (
            <p>Asset: <span className="text-slate-100 font-semibold">{req.payload?.name || req.payload?.asset_name}</span> ({req.payload?.brand || 'Generic'})</p>
          ) : req.request_type === 'import_batch' ? (
            <p>File: <span className="text-slate-100 font-semibold">{req.payload?.filename || 'Excel Import'}</span></p>
          ) : (
            <p>User: <span className="text-slate-100 font-semibold">{req.payload?.name}</span> ({req.payload?.designation || 'Staff'})</p>
          )}
        </div>

        <div className="flex flex-col gap-1 text-[10px] text-slate-500 pt-1.5 border-t border-slate-800">
          <span className="block">Submitted: {formatDate(req.created_at)}</span>
          {req.admin_note && (
            <div className={`mt-1 p-2 rounded border text-[10px] ${req.status === 'rejected' ? 'bg-red-500/5 border-red-500/10 text-red-400' : 'bg-emerald-500/5 border-emerald-500/10 text-emerald-400'}`}>
              <span className="font-bold block uppercase text-[9px] tracking-wide">Remarks:</span>
              <span className="italic">"{req.admin_note}"</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 font-display theme-manager">
      <HeroGreeting user={user} stats={stats} />

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => <KPICard key={i} {...kpi} index={i} />)}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CategoryPieChart data={categoryData} />
        <DepartmentBarChart data={deptData} />
      </div>

      {/* Submitted Requests Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Column */}
        <div className="bg-navy-900 border border-slate-700/30 rounded-2xl p-4 shadow-xl flex flex-col min-h-[400px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white">Requested (Pending)</h3>
            </div>
            <span className="bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs px-2.5 py-0.5 rounded-full font-bold">
              {pendingRequests.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {pendingRequests.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-slate-500">
                <Clock className="w-8 h-8 mb-2 opacity-30 text-amber-400" />
                <p className="text-xs">No pending requests</p>
              </div>
            ) : (
              pendingRequests.map(req => renderRequestCard(req))
            )}
          </div>
        </div>

        {/* Approved Column */}
        <div className="bg-navy-900 border border-slate-700/30 rounded-2xl p-4 shadow-xl flex flex-col min-h-[400px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">Approved (Accepted)</h3>
            </div>
            <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs px-2.5 py-0.5 rounded-full font-bold">
              {approvedRequests.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {approvedRequests.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-slate-500">
                <CheckCircle className="w-8 h-8 mb-2 opacity-30 text-emerald-400" />
                <p className="text-xs">No approved requests</p>
              </div>
            ) : (
              approvedRequests.map(req => renderRequestCard(req))
            )}
          </div>
        </div>

        {/* Rejected Column */}
        <div className="bg-navy-900 border border-slate-700/30 rounded-2xl p-4 shadow-xl flex flex-col min-h-[400px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <XCircle className="w-4 h-4 text-red-400" />
              <h3 className="text-sm font-bold text-white">Denied/Rejected</h3>
            </div>
            <span className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-2.5 py-0.5 rounded-full font-bold">
              {rejectedRequests.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {rejectedRequests.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-slate-500">
                <XCircle className="w-8 h-8 mb-2 opacity-30 text-red-400" />
                <p className="text-xs">No denied requests</p>
              </div>
            ) : (
              rejectedRequests.map(req => renderRequestCard(req))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
