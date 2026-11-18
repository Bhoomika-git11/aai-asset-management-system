import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Package, Activity, CheckCircle, UserCheck, Wrench, Trash2, AlertTriangle, IndianRupee } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import KPICard from '../components/common/KPICard';
import { LoadingFull } from '../components/common/LoadingState';
import HeroGreeting from '../components/dashboard/HeroGreeting';
import ActivityFeed from '../components/dashboard/ActivityFeed';
import WarrantyCalendar from '../components/dashboard/WarrantyCalendar';
import CategoryPieChart from '../components/charts/CategoryPieChart';
import DepartmentBarChart from '../components/charts/DepartmentBarChart';
import YearlyLineChart from '../components/charts/YearlyLineChart';
import StatusDonutChart from '../components/charts/StatusDonutChart';
import DepartmentHeatmap from '../components/charts/DepartmentHeatmap';
import { formatCurrency } from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});
  const [categoryData, setCategoryData] = useState([]);
  const [deptData, setDeptData] = useState([]);
  const [yearlyData, setYearlyData] = useState([]);
  const [statusData, setStatusData] = useState([]);
  const [heatmapData, setHeatmapData] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [warrantyData, setWarrantyData] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/stats'),
      api.get('/dashboard/category-distribution'),
      api.get('/dashboard/department-distribution'),
      api.get('/dashboard/yearly-purchases'),
      api.get('/dashboard/status-distribution'),
      api.get('/dashboard/department-heatmap'),
      api.get('/dashboard/recent-activity'),
      api.get('/dashboard/warranty-calendar'),
    ]).then(([s, c, d, y, st, h, a, w]) => {
      setStats(s.data || s);
      setCategoryData(c.data || []);
      setDeptData(d.data || []);
      setYearlyData(y.data || []);
      setStatusData(st.data || []);
      setHeatmapData(h.data || null);
      setRecentActivity(a.data || []);
      setWarrantyData(w.data || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingFull />;

  const kpis = [
    { title: 'Total Assets', value: stats.total || 0, icon: Package, color: 'cyan', trend: 15, trendValue: '+15' },
    { title: 'Active Assets', value: (stats.total || 0) - (stats.disposed || 0), icon: Activity, color: 'emerald', trend: 8 },
    { title: 'Available', value: stats.available || 0, icon: CheckCircle, color: 'green' },
    { title: 'Assigned', value: stats.assigned || 0, icon: UserCheck, color: 'blue' },
    { title: 'Under Repair', value: stats.under_repair || 0, icon: Wrench, color: 'amber' },
    { title: 'Disposed', value: stats.disposed || 0, icon: Trash2, color: 'red' },
    { title: 'Warranty Expiring', value: stats.warranty_expiring || 0, icon: AlertTriangle, color: 'amber' },
    { title: 'Total Asset Value', value: stats.total_value || 0, icon: IndianRupee, color: 'cyan', prefix: '₹', suffix: '' },
  ];

  // For the value card, show formatted currency instead
  return (
    <div className="space-y-6 font-display">
      <HeroGreeting user={user} stats={stats} />

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => <KPICard key={i} {...kpi} index={i} />)}
      </div>

      {/* Primary Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CategoryPieChart data={categoryData} />
        <DepartmentBarChart data={deptData} />
      </div>

      {/* Secondary Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StatusDonutChart data={statusData} />
        <YearlyLineChart data={yearlyData} />
      </div>

      {/* Cross-Tabular Allocation Heatmap */}
      {heatmapData && (
        <div className="w-full">
          <DepartmentHeatmap data={heatmapData} />
        </div>
      )}

      {/* Bottom Feed & Scheduling Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ActivityFeed activities={recentActivity} />
        <WarrantyCalendar assets={warrantyData} />
      </div>
    </div>
  );
}
