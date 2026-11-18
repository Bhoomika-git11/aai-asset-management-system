import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Clock, CheckCircle, XCircle, AlertTriangle, Shield, Check, X, ClipboardList } from 'lucide-react';
import api from '../services/api';
import { LoadingFull } from '../components/common/LoadingState';
import { formatDate } from '../utils/formatters';
import { useAuth } from '../contexts/AuthContext';

const priorityColors = {
  low: 'bg-slate-500/15 text-slate-400',
  medium: 'bg-blue-500/15 text-blue-400',
  high: 'bg-amber-500/15 text-amber-400',
  critical: 'bg-red-500/15 text-red-400',
};

const statusColors = {
  pending: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  approved: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  rejected: 'text-red-400 bg-red-500/10 border-red-500/20',
  fulfilled: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
};

export default function RequestsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  
  // Standard allocation requests state
  const [allocations, setAllocations] = useState([]);
  
  // System approvals state (New Asset / New Employee)
  const [approvals, setApprovals] = useState([]);
  
  // Tab configuration: 'allocation' | 'system'
  const [activeSection, setActiveSection] = useState('allocation');
  const [filter, setFilter] = useState('all');

  // Reject reason dialog state
  const [rejectId, setRejectId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submittingReject, setSubmittingReject] = useState(false);
  const [conflictUpdates, setConflictUpdates] = useState({});

  const fetchAllData = () => {
    setLoading(true);
    const promises = [
      api.get('/requests').then(res => res.data?.requests || res.requests || []),
    ];

    // Managers and Admins can query approvals
    if (user?.role === 'admin' || user?.role === 'manager') {
      promises.push(api.get('/approvals').then(res => res.data || []));
    } else {
      promises.push(Promise.resolve([]));
    }

    Promise.all(promises)
      .then(([allocRes, appRes]) => {
        setAllocations(allocRes);
        setApprovals(appRes);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAllData();
  }, [user]);

  if (loading) return <LoadingFull message="Loading requests..." />;

  // Standard allocation requests filtering
  const filteredAllocations = filter === 'all' ? allocations : allocations.filter(r => {
    if (filter === 'pending') return r.status === 'pending';
    if (filter === 'approved') return r.status?.includes('approved') || r.status === 'fulfilled';
    if (filter === 'rejected') return r.status?.includes('rejected');
    return true;
  });

  // System approvals filtering
  const filteredApprovals = filter === 'all' ? approvals : approvals.filter(r => {
    if (filter === 'pending') return r.status === 'pending';
    if (filter === 'approved') return r.status === 'approved';
    if (filter === 'rejected') return r.status === 'rejected';
    return true;
  });

  // Action Handlers for standard allocation requests
  const handleApproveAllocation = async (id) => {
    try {
      await api.put(`/requests/${id}/manager-approve`, { remarks: 'Approved' });
      fetchAllData();
    } catch (err) { console.error(err); }
  };

  const handleRejectAllocation = async (id) => {
    try {
      await api.put(`/requests/${id}/manager-reject`, { remarks: 'Rejected' });
      fetchAllData();
    } catch (err) { console.error(err); }
  };

  // Action Handlers for system approvals (new_asset, new_user)
  const handleApproveSystem = async (id) => {
    try {
      await api.put(`/approvals/${id}/review`, {
        status: 'approved',
        admin_note: 'Approved by administrator',
        update_password_on_conflict: !!conflictUpdates[id]
      });
      fetchAllData();
    } catch (err) {
      alert(err.message || 'Failed to approve request');
    }
  };

  const openRejectSystemModal = (id) => {
    setRejectId(id);
    setRejectReason('');
  };

  const handleRejectSystem = async () => {
    if (!rejectReason.trim()) return;
    setSubmittingReject(true);
    try {
      await api.put(`/approvals/${rejectId}/review`, { status: 'rejected', admin_note: rejectReason });
      setRejectId(null);
      fetchAllData();
    } catch (err) {
      alert(err.message || 'Failed to reject request');
    } finally {
      setSubmittingReject(false);
    }
  };

  return (
    <div className="space-y-6 font-display">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Requests & Approvals</h1>
          <p className="text-sm text-slate-400 mt-1">Manage asset allocations and system approval entries</p>
        </div>
      </motion.div>

      {/* Top Switcher (If Admin or Manager) */}
      {(user?.role === 'admin' || user?.role === 'manager') && (
        <div className="flex border-b border-slate-800">
          <button
            onClick={() => { setActiveSection('allocation'); setFilter('all'); }}
            className={`px-5 py-3 text-sm font-semibold transition-all border-b-2 cursor-pointer ${activeSection === 'allocation' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            Allocation Requests
          </button>
          <button
            onClick={() => { setActiveSection('system'); setFilter('all'); }}
            className={`px-5 py-3 text-sm font-semibold transition-all border-b-2 cursor-pointer ${activeSection === 'system' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            System Approvals ({approvals.filter(a => a.status === 'pending').length} Pending)
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-1.5 bg-navy-900 border border-slate-700/30 rounded-xl p-1 max-w-md">
        {['all', 'pending', 'approved', 'rejected'].map(t => {
          const list = activeSection === 'allocation' ? allocations : approvals;
          const count = t === 'all' ? list.length : list.filter(r => {
            if (t === 'pending') return r.status === 'pending';
            if (t === 'approved') return r.status === 'approved' || r.status === 'fulfilled' || r.status?.includes('approved');
            return r.status === 'rejected' || r.status?.includes('rejected');
          }).length;

          return (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${filter === t ? 'bg-navy-800 text-cyan-400 border border-slate-700/30' : 'text-slate-400 hover:text-white'}`}
            >
              {t}
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${filter === t ? 'bg-cyan-500/20 text-cyan-400' : 'bg-navy-800 text-slate-500'}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Section 1: Standard Allocation Requests */}
      {activeSection === 'allocation' && (
        <div className="space-y-3">
          {filteredAllocations.length === 0 && (
            <div className="bg-navy-900/40 border border-slate-700/20 rounded-xl py-12 text-center text-slate-500">
              <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-30 text-cyan-400" />
              <p className="text-sm">No allocation requests found</p>
            </div>
          )}
          {filteredAllocations.map((req, i) => (
            <motion.div
              key={req.id || i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.02 }}
              className="bg-navy-900 border border-slate-700/30 rounded-xl p-5 hover:border-slate-600/30 transition-all shadow-lg"
            >
              <div className="flex items-start justify-between flex-wrap gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-white capitalize">{req.request_type?.replace(/_/g, ' ')}</span>
                    <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${priorityColors[req.priority] || priorityColors.medium}`}>{req.priority}</span>
                    <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${statusColors[req.status] || 'text-slate-400'}`}>{req.status}</span>
                  </div>
                  <p className="text-xs text-slate-400">Category: <span className="text-slate-200 font-semibold">{req.category_requested}</span></p>
                  <p className="text-xs text-slate-400">Justification: <span className="text-slate-300 italic">"{req.justification}"</span></p>
                  <div className="text-[10px] text-slate-500">Submitted: {formatDate(req.created_at)}</div>
                </div>

                {req.status === 'pending' && user?.role === 'admin' && (
                  <div className="flex gap-2">
                    <button onClick={() => handleApproveAllocation(req.id)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-lg text-xs font-semibold transition-all cursor-pointer">
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button onClick={() => handleRejectAllocation(req.id)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-xs font-semibold transition-all cursor-pointer">
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Section 2: System Approvals (New Asset / Employee) */}
      {activeSection === 'system' && (
        <div className="space-y-3">
          {filteredApprovals.length === 0 && (
            <div className="bg-navy-900/40 border border-slate-700/20 rounded-xl py-12 text-center text-slate-500">
              <Shield className="w-10 h-10 mx-auto mb-2 opacity-30 text-cyan-400" />
              <p className="text-sm">No system approval requests found</p>
            </div>
          )}
          {filteredApprovals.map((req, i) => (
            <motion.div
              key={req.id || i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.02 }}
              className="bg-navy-900 border border-slate-700/30 rounded-xl p-5 hover:border-slate-600/30 transition-all shadow-lg space-y-4"
            >
              <div className="flex items-start justify-between flex-wrap gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-[9px] text-cyan-400 font-bold bg-cyan-500/10 px-2 py-0.5 rounded-full">
                      REQ #{req.id}
                    </span>
                    <span className="text-xs font-bold text-white capitalize">
                      {req.request_type === 'new_asset' ? 'New Asset Register' : req.request_type === 'import_batch' ? 'Bulk Spreadsheet Import' : 'New Employee Profile'}
                    </span>
                    <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${statusColors[req.status] || 'text-slate-400'}`}>
                      {req.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Requested By: <span className="text-slate-200 font-semibold">{req.requested_by_name}</span> ({req.role})
                  </p>
                  <p className="text-[10px] text-slate-500">Date Submitted: {formatDate(req.created_at)}</p>
                </div>

                {req.status === 'pending' && user?.role === 'admin' && (
                  <div className="flex gap-2">
                    <button onClick={() => handleApproveSystem(req.id)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-lg text-xs font-semibold transition-all cursor-pointer">
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button onClick={() => openRejectSystemModal(req.id)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-xs font-semibold transition-all cursor-pointer">
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>

              {/* Payload Breakdown */}
              <div className="bg-navy-950/60 rounded-xl p-3 border border-slate-800/40 text-xs">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-2">Form Data Payload</span>
                {req.request_type === 'new_asset' ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-300">
                      <div>Asset Name: <span className="text-white font-medium">{req.payload?.name || req.payload?.asset_name}</span></div>
                      <div>Brand/Model: <span className="text-white font-medium">{req.payload?.brand} {req.payload?.model}</span></div>
                      <div>Serial No: <span className="text-white font-medium font-mono">{req.payload?.serial_number}</span></div>
                      <div>Status: <span className="text-white font-medium capitalize">{req.payload?.status}</span></div>
                    </div>
                    {req.payload?.assign_now && (
                      <div className="pt-2 border-t border-slate-800/40 grid grid-cols-1 sm:grid-cols-3 gap-2 text-slate-300">
                        <div>Assignee Name: <span className="text-cyan-400 font-medium">{req.payload?.assigned_to_name}</span></div>
                        <div>Assignee Email: <span className="text-cyan-400 font-medium font-mono">{req.payload?.assigned_to_email}</span></div>
                        <div>Assignee Phone: <span className="text-cyan-400 font-medium font-mono">{req.payload?.assigned_to_mobile}</span></div>
                      </div>
                    )}
                  </div>
                ) : req.request_type === 'import_batch' ? (
                  <div className="space-y-2">
                    <div className="text-slate-300 font-semibold mb-1">
                      Excel Spreadsheet Import: <span className="text-cyan-400">{req.payload?.filename || 'Uploaded File'}</span>
                    </div>
                    {req.payload?.job_id && (
                      <div className="text-[10px] text-slate-400 font-mono">Job ID: #{req.payload.job_id}</div>
                    )}
                    <div className="text-[10px] text-slate-400">
                      Duplicate Strategy: <span className="text-slate-200 capitalize font-medium">{req.payload?.on_duplicate_serial || 'flag'}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
                      {(req.payload?.sheet_configs || []).map((sheet, sIdx) => (
                        <div key={sIdx} className="bg-navy-900 p-2.5 rounded-lg border border-slate-800 flex flex-col gap-1">
                          <span className="font-mono text-cyan-400 text-[11px] truncate">📄 {sheet.name}</span>
                          <span className="text-[10px] text-slate-500">
                            {sheet.import ? `Import as ${sheet.type === 'combined' ? 'Combined' : 'Registry'}` : 'Skip'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-300">
                    <div>Full Name: <span className="text-white font-medium">{req.payload?.name}</span></div>
                    <div>Employee ID: <span className="text-white font-medium font-mono">{req.payload?.employee_id}</span></div>
                    <div>Email: <span className="text-white font-medium">{req.payload?.email}</span></div>
                    <div>Designation: <span className="text-white font-medium">{req.payload?.designation}</span></div>
                  </div>
                )}
              </div>

              {/* Mismatch Conflict Warning */}
              {req.conflict && req.conflict.type === 'mobile_mismatch' && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400 rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold block">⚠️ Mobile Number Conflict Detected</span>
                      <span>An existing profile for <span className="font-semibold text-white">{req.conflict.employeeName}</span> has a different phone number. (Existing: <span className="font-mono text-white">{req.conflict.existingMobile}</span>, Request: <span className="font-mono text-white">{req.conflict.newMobile}</span>)</span>
                    </div>
                  </div>
                  {req.status === 'pending' && user?.role === 'admin' && (
                    <label className="flex items-center gap-2 cursor-pointer font-bold shrink-0 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 rounded-lg border border-amber-500/30 transition-colors select-none text-[11px]">
                      <input
                        type="checkbox"
                        checked={!!conflictUpdates[req.id]}
                        onChange={(e) => setConflictUpdates(prev => ({ ...prev, [req.id]: e.target.checked }))}
                        className="w-3.5 h-3.5 rounded border-amber-600 bg-navy-950 text-amber-500 focus:ring-amber-500/30 cursor-pointer"
                      />
                      Overwrite Password
                    </label>
                  )}
                </div>
              )}

              {req.admin_note && (
                <div className="p-3 bg-red-500/5 border border-red-500/10 text-xs text-red-400 rounded-lg flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Admin Response Notes:</span>
                    <span className="italic">"{req.admin_note}"</span>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      <AnimatePresence>
        {rejectId !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-navy-900 border border-slate-700/50 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl"
            >
              <h3 className="text-lg font-bold text-white">Reject Request</h3>
              <p className="text-xs text-slate-400">Please provide a brief administrative reason/note for rejecting this request.</p>
              
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Serial number mismatch, incorrect location details"
                className="w-full h-24 bg-navy-950 border border-slate-700/50 rounded-lg p-2.5 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-cyan-500/50 resize-none"
              />

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  onClick={() => setRejectId(null)}
                  disabled={submittingReject}
                  className="px-4 py-2 border border-slate-700/50 hover:bg-navy-800 rounded-lg text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRejectSystem}
                  disabled={submittingReject || !rejectReason.trim()}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-xs text-white font-bold transition-colors cursor-pointer"
                >
                  {submittingReject ? 'Rejecting...' : 'Reject Request'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
