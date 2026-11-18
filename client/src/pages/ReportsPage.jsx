import { motion } from 'framer-motion';
import { FileText, Download, BarChart3, Users, Shield, Package, IndianRupee } from 'lucide-react';

const reports = [
  { title: 'Monthly Asset Report', desc: 'Comprehensive monthly overview of all IT assets, acquisitions, disposals, and maintenance activities.', icon: BarChart3, color: 'cyan' },
  { title: 'Department-wise Report', desc: 'Asset distribution and utilization analysis across all AAI departments and terminals.', icon: Users, color: 'emerald' },
  { title: 'Audit Trail Report', desc: 'Complete audit log of all asset operations, user actions, and system events.', icon: Shield, color: 'purple' },
  { title: 'Stock & Inventory Report', desc: 'Current inventory levels, available stock, and reorder recommendations.', icon: Package, color: 'amber' },
  { title: 'Budget & Cost Report', desc: 'Financial analysis including asset values, depreciation, and replacement budget forecasts.', icon: IndianRupee, color: 'blue' },
  { title: 'Warranty & Maintenance Report', desc: 'Warranty expiration timeline, maintenance schedules, and service history.', icon: FileText, color: 'red' },
];

const colorMap = {
  cyan: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'hover:border-cyan-500/30' },
  emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'hover:border-emerald-500/30' },
  purple: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'hover:border-purple-500/30' },
  amber: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'hover:border-amber-500/30' },
  blue: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'hover:border-blue-500/30' },
  red: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'hover:border-red-500/30' },
};

export default function ReportsPage() {
  const handleDownload = async (format) => {
    try {
      const token = localStorage.getItem('token');
      const baseUrl = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${baseUrl}/api/v1/reports/${format}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AAI_Asset_Report.${format}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download error:', err);
      alert('Download failed. You may not have sufficient permissions.');
    }
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white">Reports & Analytics</h1>
        <p className="text-sm text-slate-400 mt-1">Generate and download asset intelligence reports</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map((r, i) => {
          const c = colorMap[r.color];
          return (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className={`bg-navy-800 border border-slate-700/50 rounded-xl p-5 ${c.border} transition-colors`}>
              <div className={`w-10 h-10 rounded-xl ${c.bg} flex items-center justify-center mb-4`}>
                <r.icon className={`w-5 h-5 ${c.text}`} />
              </div>
              <h3 className="text-sm font-semibold text-white mb-2">{r.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">{r.desc}</p>
              <div className="flex gap-2">
                <button onClick={() => handleDownload('pdf')} className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/15 text-red-400 rounded-lg text-xs font-medium hover:bg-red-500/25 transition-colors">
                  <Download className="w-3 h-3" />PDF
                </button>
                <button onClick={() => handleDownload('excel')} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/15 text-emerald-400 rounded-lg text-xs font-medium hover:bg-emerald-500/25 transition-colors">
                  <Download className="w-3 h-3" />Excel
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
