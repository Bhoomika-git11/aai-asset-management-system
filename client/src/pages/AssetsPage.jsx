import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Search, Filter, Edit, Trash2 } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import useDebounce from '../hooks/useDebounce';
import { useAuth } from '../contexts/AuthContext';

const CATEGORY_CONFIGS = {
  // all: General Inventory
  'all': {
    title: 'General Inventory',
    filters: [
      { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'under_repair', 'disposed'] },
      { name: 'departmentId', label: 'Department', type: 'select', source: 'departments' },
      { name: 'room', label: 'Room', type: 'text', placeholder: 'Room...' },
      { name: 'brand', label: 'Brand', type: 'text', placeholder: 'Brand...' },
      { name: 'purchaseYear', label: 'Purchase Year', type: 'select', options: ['2020', '2021', '2022', '2023', '2024', '2025'] },
    ],
    columns: [
      { header: 'TAG', accessor: 'asset_id', render: (val) => <span className="font-mono text-cyan-400 text-[11px]">{val}</span> },
      { header: 'NAME', accessor: 'asset_name' },
      { header: 'CATEGORY', accessor: 'category_name', render: (val, row) => row.category_name || '—' },
      { header: 'BRAND', accessor: 'brand' },
      { header: 'MODEL', accessor: 'model' },
      { header: 'ASSIGNED TO', accessor: 'assigned_to_name', render: (val) => val ? <span className="font-bold text-white uppercase">{val}</span> : '—' },
      { header: 'ROOM', accessor: 'room_number' },
    ]
  },
  // 1: Desktop
  '1': {
    title: 'Desktop Inventory',
    filters: [
      { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'under_repair', 'disposed'] },
      { name: 'departmentId', label: 'Department', type: 'select', source: 'departments' },
      { name: 'room', label: 'Room', type: 'text', placeholder: 'Room...' },
      { name: 'os', label: 'Windows OS', type: 'select', options: ['Windows 10 Pro', 'Windows 11 Pro', 'Windows Server', 'macOS', 'Linux'] },
      { name: 'cpuMake', label: 'CPU Make', type: 'select', options: ['Intel', 'AMD', 'Apple'] },
      { name: 'ram', label: 'RAM', type: 'select', options: ['4GB', '8GB', '16GB', '32GB'] },
      { name: 'storage', label: 'Storage', type: 'select', options: ['256GB SSD', '512GB SSD', '1TB HDD', '2TB HDD'] },
      { name: 'purchaseYear', label: 'Purchase Year', type: 'select', options: ['2020', '2021', '2022', '2023', '2024', '2025'] },
    ],
    columns: [
      { header: 'TAG', accessor: 'asset_id', render: (val) => <span className="font-mono text-cyan-400 text-[11px]">{val}</span> },
      { header: 'NAME', accessor: 'asset_name' },
      { header: 'ASSIGNED TO', accessor: 'assigned_to_name', render: (val) => val ? <span className="font-bold text-white uppercase">{val}</span> : '—' },
      { header: 'DESIGNATION', accessor: 'designation', render: (val) => val ? val.toUpperCase() : '—' },
      { header: 'ROOM', accessor: 'room_number' },
      { header: 'OS', accessor: 'operating_system' },
      { header: 'PROCESSOR', accessor: 'processor' },
      { header: 'RAM', accessor: 'ram' },
      { header: 'STORAGE', accessor: 'storage' },
    ]
  },
  // 3: Mono Printer
  '3': {
    title: 'Mono Printer Inventory',
    filters: [
      { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'under_repair', 'disposed'] },
      { name: 'departmentId', label: 'Department', type: 'select', source: 'departments' },
      { name: 'room', label: 'Room', type: 'text', placeholder: 'Room...' },
      { name: 'brand', label: 'Brand', type: 'select', options: ['HP', 'Canon', 'Epson', 'Brother'] },
      { name: 'model', label: 'Model', type: 'text', placeholder: 'LaserJet, imageCLASS...' },
      { name: 'purchaseYear', label: 'Purchase Year', type: 'select', options: ['2020', '2021', '2022', '2023', '2024', '2025'] },
    ],
    columns: [
      { header: 'TAG', accessor: 'asset_id', render: (val) => <span className="font-mono text-cyan-400 text-[11px]">{val}</span> },
      { header: 'BRAND', accessor: 'brand' },
      { header: 'MODEL', accessor: 'model' },
      { header: 'ASSIGNED TO', accessor: 'assigned_to_name', render: (val) => val ? <span className="font-bold text-white uppercase">{val}</span> : '—' },
      { header: 'ROOM', accessor: 'room_number' },
      { header: 'TONER STATUS', accessor: 'toner', render: () => <span className="text-emerald-400 font-semibold">OK</span> },
      { header: 'NETWORK', accessor: 'network', render: () => <span className="text-slate-400 font-medium">YES</span> },
      { header: 'DUPLEX', accessor: 'duplex', render: () => <span className="text-slate-400 font-medium">YES</span> },
    ]
  },
  // 5: Scanner
  '5': {
    title: 'Scanner Inventory',
    filters: [
      { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'under_repair', 'disposed'] },
      { name: 'departmentId', label: 'Department', type: 'select', source: 'departments' },
      { name: 'room', label: 'Room', type: 'text', placeholder: 'Room...' },
      { name: 'brand', label: 'Brand', type: 'select', options: ['Canon', 'Epson', 'Fujitsu'] },
      { name: 'purchaseYear', label: 'Purchase Year', type: 'select', options: ['2020', '2021', '2022', '2023', '2024', '2025'] },
    ],
    columns: [
      { header: 'TAG', accessor: 'asset_id', render: (val) => <span className="font-mono text-cyan-400 text-[11px]">{val}</span> },
      { header: 'BRAND', accessor: 'brand' },
      { header: 'MODEL', accessor: 'model' },
      { header: 'ASSIGNED TO', accessor: 'assigned_to_name', render: (val) => val ? <span className="font-bold text-white uppercase">{val}</span> : '—' },
      { header: 'ROOM', accessor: 'room_number' },
      { header: 'TYPE', accessor: 'scanner_type', render: () => 'Document ADF' },
      { header: 'RESOLUTION', accessor: 'resolution', render: () => '1200 dpi' },
    ]
  },
  // 6: UPS
  '6': {
    title: 'UPS Inventory',
    filters: [
      { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'under_repair', 'disposed'] },
      { name: 'departmentId', label: 'Department', type: 'select', source: 'departments' },
      { name: 'room', label: 'Room', type: 'text', placeholder: 'Room...' },
      { name: 'brand', label: 'Brand', type: 'select', options: ['APC', 'Eaton', 'Microtek'] },
      { name: 'purchaseYear', label: 'Purchase Year', type: 'select', options: ['2020', '2021', '2022', '2023', '2024', '2025'] },
    ],
    columns: [
      { header: 'TAG', accessor: 'asset_id', render: (val) => <span className="font-mono text-cyan-400 text-[11px]">{val}</span> },
      { header: 'BRAND', accessor: 'brand' },
      { header: 'MODEL', accessor: 'model' },
      { header: 'ROOM', accessor: 'room_number' },
      { header: 'CAPACITY', accessor: 'capacity', render: () => '1500 VA' },
      { header: 'BACKUP TIME', accessor: 'backup', render: () => '30 mins' },
      { header: 'BATTERY HEALTH', accessor: 'battery_health', render: () => <span className="text-emerald-400 font-semibold">100%</span> },
    ]
  },
  // 7: Biometric Machine
  '7': {
    title: 'Biometric Machine Inventory',
    filters: [
      { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'under_repair', 'disposed'] },
      { name: 'departmentId', label: 'Department', type: 'select', source: 'departments' },
      { name: 'room', label: 'Room', type: 'text', placeholder: 'Room...' },
      { name: 'brand', label: 'Brand', type: 'select', options: ['ZKTeco', 'eSSL'] },
      { name: 'purchaseYear', label: 'Purchase Year', type: 'select', options: ['2020', '2021', '2022', '2023', '2024', '2025'] },
    ],
    columns: [
      { header: 'TAG', accessor: 'asset_id', render: (val) => <span className="font-mono text-cyan-400 text-[11px]">{val}</span> },
      { header: 'BRAND', accessor: 'brand' },
      { header: 'MODEL', accessor: 'model' },
      { header: 'ROOM', accessor: 'room_number' },
      { header: 'FINGERPRINT', accessor: 'finger', render: () => 'YES' },
      { header: 'FACE REC', accessor: 'face', render: () => 'YES' },
      { header: 'RFID', accessor: 'rfid', render: () => 'YES' },
    ]
  }
};

const getConfig = (catId) => {
  if (catId === '2') return CATEGORY_CONFIGS['1']; // Desktop All in One falls back to Desktop
  if (catId === '4') return CATEGORY_CONFIGS['3']; // MF Machine falls back to Mono Printer
  return CATEGORY_CONFIGS[catId] || CATEGORY_CONFIGS['all'];
};

export default function AssetsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Read category_id from query params, defaulting to 'all' so a category workspace is always selected
  const categoryId = searchParams.get('category_id') || 'all';

  const [assets, setAssets] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Search input filters (debounced)
  const [search, setSearch] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const debouncedAssignedTo = useDebounce(assignedTo, 400);

  // Additional dynamic filters values state
  const [filterValues, setFilterValues] = useState({});

  // Wipe registry modal states (Admin only)
  const [wipeModalOpen, setWipeModalOpen] = useState(false);
  const [wipeConfirmText, setWipeConfirmText] = useState('');
  const [wiping, setWiping] = useState(false);
  const [wipeStatus, setWipeStatus] = useState('');

  const currentConfig = getConfig(categoryId);

  // Fetch departments list
  useEffect(() => {
    api.get('/departments')
      .then((res) => setDepartments(res.data || res || []))
      .catch(console.error);
  }, []);

  // Fetch assets list matching config filters
  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set('page', page);
    params.set('limit', 20);
    if (categoryId && categoryId !== 'all') {
      params.set('category_id', categoryId);
    }

    if (debouncedSearch) params.set('search', debouncedSearch);
    if (debouncedAssignedTo) params.set('assigned_to', debouncedAssignedTo);

    Object.keys(filterValues).forEach((key) => {
      const val = filterValues[key];
      if (val) {
        if (key === 'status') params.set('status', val);
        else if (key === 'departmentId') params.set('department_id', val);
        else if (key === 'room') params.set('room', val);
        else if (key === 'os') params.set('os', val);
        else if (key === 'cpuMake') params.set('cpu_make', val);
        else if (key === 'brand') params.set('brand', val);
        else if (key === 'model') params.set('model', val);
        else if (key === 'ram') params.set('ram', val);
        else if (key === 'storage') params.set('storage', val);
        else if (key === 'healthScore') params.set('health_score', val);
        else if (key === 'purchaseYear') params.set('purchase_year', val);
        else if (key === 'processor') params.set('processor', val);
      }
    });

    api.get(`/assets?${params.toString()}`)
      .then((res) => {
        setAssets(res.data || res.assets || []);
        setTotalPages(res.totalPages || res.total_pages || 1);
        setTotalCount(res.pagination?.total || (res.data || res.assets || []).length);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page, categoryId, filterValues, debouncedSearch, debouncedAssignedTo]);

  // Reset page when category or filters update
  useEffect(() => {
    setPage(1);
  }, [categoryId, filterValues, debouncedSearch, debouncedAssignedTo]);

  // Sync category state when URL changes, and reset page
  useEffect(() => {
    setFilterValues({});
    setSearch('');
    setAssignedTo('');
  }, [categoryId]);

  const handleFilterChange = (name, value) => {
    setFilterValues(prev => ({ ...prev, [name]: value }));
  };

  const handleClearFilters = () => {
    setSearch('');
    setAssignedTo('');
    setFilterValues({});
    setSearchParams({ category_id: categoryId });
  };

  const handleWipeAssetsSubmit = async (e) => {
    e.preventDefault();
    if (wipeConfirmText !== 'DELETE ALL ASSETS') return;
    setWiping(true);
    setWipeStatus('');
    try {
      await api.delete('/assets');
      setWipeStatus('Registry wiped successfully. Refreshing...');
      setTimeout(() => {
        setWipeModalOpen(false);
        setWipeConfirmText('');
        setWiping(false);
        window.location.reload();
      }, 1500);
    } catch (err) {
      setWipeStatus(err.message || 'Failed to wipe assets');
      setWiping(false);
    }
  };

  // Compile table columns dynamically
  const columns = [
    {
      header: '#',
      accessor: 'id',
      render: (val, row, i) => <span className="text-slate-500 font-mono text-xs">{((page - 1) * 20) + i + 1}</span>,
    },
    ...currentConfig.columns,
    {
      header: 'STATUS',
      accessor: 'status',
      render: (val) => {
        const text = (val || 'available').toUpperCase();
        let bg = 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
        if (val === 'in_use' || val === 'assigned') bg = 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
        if (val === 'available') bg = 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
        if (val === 'under_repair') bg = 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
        if (val === 'disposed') bg = 'bg-red-500/10 text-red-400 border border-red-500/20';
        return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${bg}`}>{text}</span>;
      }
    },
    {
      header: 'ACTIONS',
      accessor: 'id',
      render: (val, row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); navigate(`/assets/${row.id}`); }}
            className="p-1 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 rounded-lg transition-colors cursor-pointer"
          >
            <Edit className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6 animate-fade-in"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 text-shadow-glow tracking-tight capitalize">
            {currentConfig.title}
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            {assets.length} of {totalCount} assets shown
          </p>
        </div>

        <div className="flex items-center gap-2">
          {user?.role === 'admin' && (
            <button
              onClick={() => setWipeModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600/10 hover:bg-red-650/20 border border-red-500/20 hover:border-red-500/40 text-red-400 text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Wipe Registry
            </button>
          )}
          <button
            onClick={() => navigate('/assets/new')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-lg transition-colors shadow-lg shadow-cyan-500/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Asset
          </button>
        </div>
      </div>

      {/* Dynamic Filters Form */}
      <div className="bg-navy-900 border border-slate-700/30 rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {/* Default Search input */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search Tag, Serial, Model..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-navy-950/60 border border-slate-700/50 rounded-lg text-xs text-white placeholder:text-slate-650 focus:outline-none focus:border-cyan-500/50"
              />
            </div>
          </div>

          {/* Default Assigned To input */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Assigned To</label>
            <input
              type="text"
              placeholder="Search employee..."
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full px-3 py-2 bg-navy-950/60 border border-slate-700/50 rounded-lg text-xs text-white placeholder:text-slate-650 focus:outline-none focus:border-cyan-500/50"
            />
          </div>

          {/* Dynamic Configuration Filters */}
          {currentConfig.filters.map((filter) => {
            if (filter.type === 'text') {
              return (
                <div key={filter.name}>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">{filter.label}</label>
                  <input
                    type="text"
                    placeholder={filter.placeholder}
                    value={filterValues[filter.name] || ''}
                    onChange={(e) => handleFilterChange(filter.name, e.target.value)}
                    className="w-full px-3 py-2 bg-navy-950/60 border border-slate-700/50 rounded-lg text-xs text-white placeholder:text-slate-650 focus:outline-none focus:border-cyan-500/50"
                  />
                </div>
              );
            }

            if (filter.type === 'select') {
              return (
                <div key={filter.name}>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">{filter.label}</label>
                  <select
                    value={filterValues[filter.name] || ''}
                    onChange={(e) => handleFilterChange(filter.name, e.target.value)}
                    className="w-full px-3 py-2 bg-navy-950/60 border border-slate-700/50 rounded-lg text-xs text-slate-350 focus:outline-none focus:border-cyan-500/50 cursor-pointer"
                  >
                    <option value="">All {filter.label.toLowerCase()}</option>
                    {filter.source === 'departments' ? (
                      departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                      ))
                    ) : (
                      filter.options.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))
                    )}
                  </select>
                </div>
              );
            }

            return null;
          })}

          {/* Clear Filters Button */}
          <div className="flex items-end">
            <button
              onClick={handleClearFilters}
              className="w-full py-2 bg-navy-850 hover:bg-navy-800 border border-slate-700/50 text-slate-300 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic Data Table */}
      <DataTable
        columns={columns}
        data={assets}
        loading={loading}
        emptyMessage="No assets found matching filters"
        onRowClick={(row) => navigate(`/assets/${row.id}`)}
        pagination={{
          page,
          totalPages,
          onPageChange: setPage,
        }}
      />

      {/* Wipe Registry Modal */}
      {wipeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-navy-900 border border-red-500/30 rounded-2xl w-full max-w-md shadow-2xl p-6 relative animate-scale-up">
            <h3 className="text-base font-bold text-red-400 mb-2 flex items-center gap-2">
              ⚠️ Wipe Asset Registry
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              This action will permanently delete all asset records, maintenance schedules, and history details. To confirm, type <span className="font-bold text-white font-mono bg-navy-950 px-2 py-0.5 rounded border border-slate-800 text-[11px]">DELETE ALL ASSETS</span> below.
            </p>

            {wipeStatus && (
              <div className="p-2 bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center rounded-lg mb-4">
                {wipeStatus}
              </div>
            )}

            <form onSubmit={handleWipeAssetsSubmit} className="space-y-4">
              <input
                type="text"
                required
                placeholder="Type confirmation phrase"
                value={wipeConfirmText}
                onChange={(e) => setWipeConfirmText(e.target.value)}
                className="w-full bg-navy-950 border border-slate-700/50 rounded-lg px-3 py-2.5 text-xs text-white placeholder-slate-650 outline-none focus:border-red-500/50"
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-850">
                <button
                  type="button"
                  onClick={() => { setWipeModalOpen(false); setWipeConfirmText(''); }}
                  className="px-4 py-2 bg-navy-800 hover:bg-navy-750 text-slate-350 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={wipeConfirmText !== 'DELETE ALL ASSETS' || wiping}
                  className="px-4 py-2 bg-red-650 hover:bg-red-750 disabled:opacity-30 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                >
                  {wiping ? 'Wiping...' : 'Confirm Wipe'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}
