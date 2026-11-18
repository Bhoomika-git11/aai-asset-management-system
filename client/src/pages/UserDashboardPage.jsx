import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Package, Shield, MapPin, Cpu, Calendar, Activity, CheckCircle2, Wrench } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { LoadingFull } from '../components/common/LoadingState';
import { formatDate, getHealthBg } from '../utils/formatters';

export default function UserDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [myAssets, setMyAssets] = useState([]);

  useEffect(() => {
    setLoading(true);
    api.get('/assets')
      .then((res) => {
        // Due to server RLS logic, this will return only the viewer's assets
        setMyAssets(res.data || res.assets || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingFull message="Retrieving your assigned assets..." />;

  return (
    <div className="space-y-6 font-display theme-staff">
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative bg-navy-900 border border-slate-700/30 rounded-2xl p-6 overflow-hidden shadow-xl"
      >
        <div className="absolute top-1/2 right-12 -translate-y-1/2 opacity-5 pointer-events-none">
          <Shield className="w-48 h-48 text-emerald-400" />
        </div>
        <div className="relative z-10 space-y-1">
          <h1 className="text-2xl font-bold text-white">Welcome, {user?.full_name}</h1>
          <p className="text-sm text-slate-400">View and track your active hardware assignments</p>
        </div>
      </motion.div>

      {/* Assets Grid */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider">My Assigned Assets ({myAssets.length})</h2>
        
        {myAssets.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-navy-900/40 border border-slate-700/20 rounded-2xl p-12 text-center text-slate-500 shadow-xl"
          >
            <Package className="w-12 h-12 mx-auto mb-3 opacity-20 text-emerald-400" />
            <p className="text-sm">You do not have any assigned hardware assets at this time.</p>
            <p className="text-xs text-slate-600 mt-1">If this is an error, please contact the IT Administrator.</p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myAssets.map((asset, i) => (
              <motion.div
                key={asset.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-navy-900 border border-slate-700/30 hover:border-emerald-500/40 rounded-2xl p-5 shadow-xl transition-all duration-300 flex flex-col justify-between space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-[10px] text-emerald-400 font-bold uppercase bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      {asset.asset_id}
                    </span>
                    <h3 className="text-base font-bold text-white mt-2">{asset.asset_name}</h3>
                    <p className="text-xs text-slate-400">{asset.brand} {asset.model}</p>
                  </div>
                  
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-navy-800 border border-slate-700/20 rounded-xl text-xs text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                    <span>{asset.room_number || 'Room N/A'} ({asset.building || 'Building N/A'})</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-slate-800 pt-4 text-xs">
                  {/* System specifications */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Specifications</span>
                    <div className="flex items-center gap-1 text-slate-300">
                      <Cpu className="w-3.5 h-3.5 text-slate-500" />
                      <span className="truncate">{asset.processor || asset.operating_system || 'Standard Config'}</span>
                    </div>
                  </div>

                  {/* Assignment Date */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Assigned Date</span>
                    <div className="flex items-center gap-1 text-slate-300">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>{formatDate(asset.purchase_date || asset.created_at)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  {/* Health status */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider">Health</span>
                    <div className="w-16 h-1.5 bg-navy-850 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${getHealthBg(asset.health_score ?? 100)}`} style={{ width: `${asset.health_score ?? 100}%` }} />
                    </div>
                    <span className="text-xs text-slate-400 font-mono">{asset.health_score ?? 100}%</span>
                  </div>

                  {/* Status Indicator */}
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs text-emerald-400 font-semibold capitalize">{asset.status}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
