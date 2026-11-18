import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Mail, Phone, Building2, MapPin, Calendar, Briefcase } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import { LoadingFull } from '../components/common/LoadingState';
import { formatDate, formatCurrency } from '../utils/formatters';

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 p-3 bg-navy-700/30 rounded-lg">
      <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0 mt-0.5">
        <Icon className="w-4 h-4 text-blue-400" />
      </div>
      <div>
        <p className="text-[11px] text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-sm text-white font-medium mt-0.5">{value || '—'}</p>
      </div>
    </div>
  );
}

export default function EmployeeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/employees/${id}`),
      api.get(`/employees/${id}/assets`).catch(() => ({ data: [] })),
    ])
      .then(([empRes, assetsRes]) => {
        setEmployee(empRes.data || empRes);
        setAssets(assetsRes.data || assetsRes || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingFull />;
  if (!employee) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <User className="w-12 h-12 text-slate-600" />
        <p className="text-slate-400">Employee not found</p>
        <button onClick={() => navigate('/employees')} className="text-cyan-400 text-sm hover:underline">Back to Employees</button>
      </div>
    );
  }

  const assetColumns = [
    {
      header: 'Asset ID',
      accessor: 'asset_id',
      render: (val) => <span className="font-mono text-cyan-400 text-xs">{val}</span>,
    },
    { header: 'Name', accessor: 'name' },
    { header: 'Category', accessor: 'subcategory' },
    { header: 'Brand', accessor: 'brand' },
    {
      header: 'Status',
      accessor: 'status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      header: 'Purchase Cost',
      accessor: 'purchase_cost',
      render: (val) => <span className="font-mono text-sm">{formatCurrency(val)}</span>,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/employees')}
          className="p-2 rounded-lg bg-navy-800 border border-slate-700/50 text-slate-400 hover:text-white hover:border-slate-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-white">{employee.name}</h1>
          <p className="text-sm text-slate-400">{employee.designation || 'Employee'}</p>
        </div>
      </div>

      {/* Profile Info Grid */}
      <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Profile Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <InfoItem icon={Briefcase} label="Employee ID" value={employee.employee_id} />
          <InfoItem icon={Mail} label="Email" value={employee.email} />
          <InfoItem icon={Phone} label="Phone" value={employee.phone} />
          <InfoItem icon={Building2} label="Department" value={employee.department_name || employee.department} />
          <InfoItem icon={MapPin} label="Office Location" value={employee.office_location} />
          <InfoItem icon={MapPin} label="Room" value={employee.room_number || employee.room} />
          <InfoItem icon={Calendar} label="Joining Date" value={formatDate(employee.joining_date)} />
        </div>
      </div>

      {/* Assigned Assets */}
      <div>
        <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
          Current Assets
          <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 text-[11px] font-mono">{assets.length}</span>
        </h3>
        <DataTable
          columns={assetColumns}
          data={assets}
          emptyMessage="No assets assigned to this employee"
          onRowClick={(row) => navigate(`/assets/${row.id}`)}
        />
      </div>
    </motion.div>
  );
}
