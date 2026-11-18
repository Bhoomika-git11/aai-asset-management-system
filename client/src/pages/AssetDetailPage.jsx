import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Package, Cpu, MapPin, IndianRupee, UserCheck,
  Server, Monitor, HardDrive, Wifi, Calendar, FileText, Building2, Shield
} from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/common/StatusBadge';
import { LoadingFull } from '../components/common/LoadingState';
import { formatCurrency, formatDate } from '../utils/formatters';
import HealthGauge from '../components/charts/HealthGauge';
import AssetLifecycleTimeline from '../components/charts/AssetLifecycleTimeline';

function InfoCard({ icon: Icon, title, children }) {
  return (
    <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-cyan-400" />
        </div>
        <h3 className="text-sm font-semibold text-white">{title}</h3>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between items-start gap-4">
      <span className="text-xs text-slate-400 shrink-0">{label}</span>
      <span className="text-sm text-white text-right font-medium truncate">{value || '—'}</span>
    </div>
  );
}

export default function AssetDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [asset, setAsset] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/assets/${id}`),
      api.get(`/assets/${id}/history`).catch(() => ({ data: [] })),
    ])
      .then(([assetRes, historyRes]) => {
        setAsset(assetRes.data || assetRes);
        setHistory(historyRes.data || historyRes || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingFull />;
  if (!asset) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <Package className="w-12 h-12 text-slate-600" />
        <p className="text-slate-400">Asset not found</p>
        <button onClick={() => navigate('/assets')} className="text-cyan-400 text-sm hover:underline">Back to Assets</button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/assets')}
            className="p-2 rounded-lg bg-navy-800 border border-slate-700/50 text-slate-400 hover:text-white hover:border-slate-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-white">{asset.asset_name}</h1>
              <StatusBadge status={asset.status} />
            </div>
            <p className="text-sm font-mono text-cyan-400 mt-0.5">{asset.asset_id}</p>
          </div>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* Basic Information */}
        <InfoCard icon={Package} title="Basic Information">
          <InfoRow label="Name" value={asset.asset_name} />
          <InfoRow label="Category" value={asset.category_name} />
          <InfoRow label="Subcategory" value={asset.subcategory} />
          <InfoRow label="Brand" value={asset.brand} />
          <InfoRow label="Model" value={asset.model} />
        </InfoCard>

        {/* Technical Specifications */}
        <InfoCard icon={Cpu} title="Technical Specifications">
          <InfoRow label="Serial Number" value={asset.serial_number} />
          <InfoRow label="MAC Address" value={asset.mac_address} />
          <InfoRow label="IP Address" value={asset.ip_address} />
          <InfoRow label="Operating System" value={asset.operating_system} />
          <InfoRow label="RAM" value={asset.ram} />
          <InfoRow label="Storage" value={asset.storage} />
          <InfoRow label="Processor" value={asset.processor} />
        </InfoCard>

        {/* Location */}
        <InfoCard icon={MapPin} title="Location">
          <InfoRow label="Building" value={asset.building} />
          <InfoRow label="Floor" value={asset.floor} />
          <InfoRow label="Room Number" value={asset.room_number} />
        </InfoCard>

        {/* Financial Information */}
        <InfoCard icon={IndianRupee} title="Financial Information">
          <InfoRow label="Purchase Cost" value={formatCurrency(asset.purchase_cost)} />
          <InfoRow label="Invoice Number" value={asset.invoice_number} />
          <InfoRow label="Vendor" value={asset.vendor} />
          <InfoRow label="Warranty Expiry" value={formatDate(asset.warranty_expiry)} />
          <InfoRow label="Purchase Date" value={formatDate(asset.purchase_date)} />
        </InfoCard>

        {/* Assignment */}
        <InfoCard icon={UserCheck} title="Assignment">
          <InfoRow label="Assigned To" value={asset.employee_name || asset.assigned_to_name} />
          <InfoRow label="Department" value={asset.department_name || asset.department} />
        </InfoCard>

        {/* Health Gauge */}
        <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5 flex flex-col items-center justify-center">
          <h3 className="text-sm font-semibold text-white mb-4">Asset Health Score</h3>
          <HealthGauge score={asset.health_score ?? 0} />
        </div>
      </div>

      {/* Lifecycle Timeline */}
      <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Asset Lifecycle History</h3>
        <AssetLifecycleTimeline history={history} />
      </div>
    </motion.div>
  );
}
