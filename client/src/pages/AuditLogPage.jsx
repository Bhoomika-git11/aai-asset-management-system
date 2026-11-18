import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Search, Shield, X, Eye, Info, Clock } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import useDebounce from '../hooks/useDebounce';
import { formatDate } from '../utils/formatters';

const ACTIONS = [
  { value: '', label: 'All Actions' },
  { value: 'CREATE', label: 'Create' },
  { value: 'UPDATE', label: 'Update' },
  { value: 'DELETE', label: 'Delete' },
  { value: 'DELETE_ALL', label: 'Delete All' },
  { value: 'ASSIGN', label: 'Assign' },
  { value: 'UNASSIGN', label: 'Unassign' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'MANAGER_APPROVE', label: 'Manager Approve' },
  { value: 'MANAGER_REJECT', label: 'Manager Reject' },
  { value: 'IT_APPROVE', label: 'IT Approve' },
  { value: 'IT_REJECT', label: 'IT Reject' },
  { value: 'FULFILL', label: 'Fulfill Request' },
];

const ENTITIES = [
  { value: '', label: 'All Entity Types' },
  { value: 'ASSET', label: 'Asset' },
  { value: 'REQUEST', label: 'Request' },
  { value: 'EMPLOYEE', label: 'Employee' },
  { value: 'DEPARTMENT', label: 'Department' },
  { value: 'CATEGORY', label: 'Category' },
];

const actionColors = {
  CREATE: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  UPDATE: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  DELETE: 'text-red-400 bg-red-500/10 border-red-500/20',
  DELETE_ALL: 'text-red-400 bg-red-500/10 border-red-500/20',
  ASSIGN: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  UNASSIGN: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  MAINTENANCE: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  MANAGER_APPROVE: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  MANAGER_REJECT: 'text-red-400 bg-red-500/10 border-red-500/20',
  IT_APPROVE: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  IT_REJECT: 'text-red-400 bg-red-500/10 border-red-500/20',
  FULFILL: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
};

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const debouncedSearch = useDebounce(search, 400);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set('page', page);
    params.set('limit', 15);
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (action) params.set('action', action);
    if (entityType) params.set('entity_type', entityType);

    api.get(`/dashboard/audit-logs?${params.toString()}`)
      .then((res) => {
        setLogs(res.data?.logs || res.logs || []);
        setTotalPages(res.data?.pagination?.totalPages || res.totalPages || 1);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page, debouncedSearch, action, entityType]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, action, entityType]);

  const columns = [
    {
      header: 'Timestamp',
      accessor: 'created_at',
      render: (val) => (
        <span className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
          <Clock className="w-3.5 h-3.5 opacity-60" />
          {formatDate(val)}
        </span>
      ),
    },
    {
      header: 'User',
      accessor: 'user_name',
      render: (val, row) => (
        <div className="flex flex-col">
          <span className="font-semibold text-white text-xs">{val || 'System'}</span>
          <span className="text-[10px] text-slate-500 font-mono">{row.user_email}</span>
        </div>
      ),
    },
    {
      header: 'Action',
      accessor: 'action',
      render: (val) => (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${actionColors[val] || 'text-slate-400 bg-slate-500/10 border-slate-500/20'}`}>
          {val?.toLowerCase().replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      header: 'Target Entity',
      accessor: 'entity_type',
      render: (val, row) => (
        <span className="text-xs font-medium text-slate-300">
          {val} {row.entity_id ? `(#${row.entity_id})` : ''}
        </span>
      ),
    },
    {
      header: 'IP Address',
      accessor: 'ip_address',
      render: (val) => <span className="font-mono text-xs text-slate-500">{val || '—'}</span>,
    },
    {
      header: 'Details',
      accessor: 'id',
      render: (_, row) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setSelectedLog(row);
          }}
          className="p-1 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 rounded transition-colors cursor-pointer"
          title="Inspect log details"
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  const formatJson = (jsonStr) => {
    if (!jsonStr) return 'No detailed payload on record.';
    try {
      const parsed = JSON.parse(jsonStr);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return jsonStr;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6 font-display"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-navy-900 border border-slate-700/30 flex items-center justify-center">
          <FileText className="w-5 h-5 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            System Audit Log Trail
          </h1>
          <p className="text-xs text-slate-450 mt-1">Registry of configuration changes, security events, and operator activity</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by operator email, action, details..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-navy-850 border border-slate-750/50 rounded-lg text-sm text-white placeholder:text-slate-550 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors"
          />
        </div>

        {/* Action Select */}
        <select
          value={action}
          onChange={(e) => setAction(e.target.value)}
          className="px-3 py-2 bg-navy-800 border border-slate-700/50 rounded-lg text-sm text-slate-300 focus:outline-none focus:border-cyan-500/50 transition-colors min-w-[160px] cursor-pointer"
        >
          {ACTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        {/* Entity Type Select */}
        <select
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          className="px-3 py-2 bg-navy-800 border border-slate-700/50 rounded-lg text-sm text-slate-300 focus:outline-none focus:border-cyan-500/50 transition-colors min-w-[160px] cursor-pointer"
        >
          {ENTITIES.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Logs Table */}
      <DataTable
        columns={columns}
        data={logs}
        loading={loading}
        emptyMessage="No audit log records found matching the filters."
        onRowClick={(row) => setSelectedLog(row)}
        pagination={{
          page,
          totalPages,
          onPageChange: setPage,
        }}
      />

      {/* Details Modal */}
      <AnimatePresence>
        {selectedLog && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-navy-900 border border-slate-750 rounded-2xl w-full max-w-2xl shadow-2xl p-6 relative max-h-[90vh] flex flex-col"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-4 flex-shrink-0">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Shield className="w-5 h-5 text-cyan-400" />
                  Audit Log Details
                </h3>
                <button
                  onClick={() => setSelectedLog(null)}
                  className="p-1 rounded-lg text-slate-500 hover:text-white hover:bg-navy-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="space-y-4 overflow-y-auto pr-1 flex-1 text-xs">
                {/* Meta details */}
                <div className="grid grid-cols-2 gap-4 bg-navy-950/60 p-4 border border-slate-850 rounded-xl">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Operator</span>
                    <span className="text-white text-sm font-bold block mt-1">{selectedLog.user_name || 'System'}</span>
                    <span className="text-[10px] text-slate-450 font-mono block">{selectedLog.user_email}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Timestamp</span>
                    <span className="text-white text-xs block mt-1">{formatDate(selectedLog.created_at)}</span>
                  </div>
                  <div className="mt-2">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Action & Target</span>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-bold border capitalize ${actionColors[selectedLog.action] || 'text-slate-400 bg-slate-500/10'}`}>
                        {selectedLog.action?.toLowerCase().replace(/_/g, ' ')}
                      </span>
                      <span className="text-slate-300 font-semibold">{selectedLog.entity_type} {selectedLog.entity_id ? `(#${selectedLog.entity_id})` : ''}</span>
                    </div>
                  </div>
                  <div className="mt-2">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Source IP</span>
                    <span className="text-slate-350 font-mono block mt-1">{selectedLog.ip_address || 'N/A'}</span>
                  </div>
                </div>

                {/* User Agent */}
                <div className="bg-navy-950/40 border border-slate-850 p-3 rounded-lg flex items-start gap-2">
                  <Info className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">User Agent</span>
                    <span className="text-[11px] text-slate-450 font-mono break-all">{selectedLog.user_agent || 'Unknown'}</span>
                  </div>
                </div>

                {/* Payload details */}
                <div className="space-y-1.5">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">Logged Payload / Details</span>
                  <pre className="bg-navy-950 p-4 border border-slate-850 rounded-xl font-mono text-[10.5px] leading-relaxed text-slate-350 overflow-x-auto max-h-[300px]">
                    {formatJson(selectedLog.details)}
                  </pre>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end pt-4 border-t border-slate-800/80 mt-4 flex-shrink-0">
                <button
                  onClick={() => setSelectedLog(null)}
                  className="px-4 py-2 bg-navy-800 hover:bg-navy-750 text-slate-300 font-bold rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
