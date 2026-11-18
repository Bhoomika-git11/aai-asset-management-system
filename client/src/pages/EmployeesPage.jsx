import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, Search, Trash2, Plus, Shield, Mail, Lock } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import useDebounce from '../hooks/useDebounce';
import { useAuth } from '../contexts/AuthContext';
import AddEmployeeModal from '../components/dashboard/AddEmployeeModal';

export default function EmployeesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('employees'); // 'employees' | 'users'
  
  // Employees list states
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const debouncedSearch = useDebounce(search, 400);

  // Users list states (Admin only)
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userFullName, setUserFullName] = useState('');
  const [userRole, setUserRole] = useState('employee');
  const [userError, setUserError] = useState('');
  const [userSubmitting, setUserSubmitting] = useState(false);

  const isSystemAdmin = ['admin', 'manager'].includes(user?.role);

  // Load employees
  useEffect(() => {
    if (activeTab !== 'employees') return;
    setLoading(true);
    const params = new URLSearchParams();
    params.set('page', page);
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (department) params.set('department', department);

    api.get(`/employees?${params.toString()}`)
      .then((res) => {
        setEmployees(res.data?.employees || res.employees || []);
        setTotalPages(res.data?.pagination?.totalPages || res.totalPages || res.total_pages || 1);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page, debouncedSearch, department, refreshTrigger, activeTab]);

  // Load user accounts (Admins & Managers)
  const fetchUsers = () => {
    if (!isSystemAdmin) return;
    setUsersLoading(true);
    api.get('/auth/users')
      .then(res => {
        setUsers(res.data || []);
      })
      .catch(console.error)
      .finally(() => setUsersLoading(false));
  };

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab]);

  useEffect(() => { setPage(1); }, [debouncedSearch, department]);

  // Delete User handler
  const handleDeleteUser = async (userId) => {
    if (!confirm('Are you sure you want to delete this user login account?')) return;
    try {
      await api.delete(`/auth/users/${userId}`);
      fetchUsers();
    } catch (err) {
      alert(err.message || 'Failed to delete user account');
    }
  };

  // Reset Password handler
  const handleResetPassword = async (userId) => {
    if (!confirm('Are you sure you want to reset this user\'s password to their default?')) return;
    try {
      const res = await api.post(`/auth/users/${userId}/reset-password`);
      alert(res.data?.message || res.message || 'Password reset successfully');
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to reset password');
    }
  };

  // Add User Form submit handler
  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    setUserError('');
    setUserSubmitting(true);
    try {
      await api.post('/auth/register', {
        email: userEmail,
        password: userPassword,
        full_name: userFullName,
        role: userRole
      });
      setUserEmail('');
      setUserPassword('');
      setUserFullName('');
      setUserRole('employee');
      setUserModalOpen(false);
      fetchUsers();
    } catch (err) {
      setUserError(err.message || 'Failed to register new user');
    } finally {
      setUserSubmitting(false);
    }
  };

  const employeeColumns = [
    {
      header: 'Employee ID',
      accessor: 'employee_id',
      render: (val) => <span className="font-mono text-cyan-400 text-xs">{val}</span>,
    },
    { header: 'Name', accessor: 'name' },
    { header: 'Designation', accessor: 'designation' },
    {
      header: 'Department',
      accessor: 'department',
      render: (val, row) => row.department_name || val || '—',
    },
    { header: 'Room', accessor: 'room_number' },
    {
      header: 'Email',
      accessor: 'email',
      render: (val) => <span className="text-slate-400">{val || '—'}</span>,
    },
  ];

  const userColumns = [
    {
      header: '#',
      accessor: 'id',
      render: (val, row, i) => <span className="text-slate-500 font-mono text-xs">{i + 1}</span>,
    },
    {
      header: 'Full Name',
      accessor: 'full_name',
      render: (val) => <span className="font-semibold text-white">{val || '—'}</span>,
    },
    {
      header: 'Email Address',
      accessor: 'email',
      render: (val) => <span className="font-mono text-xs text-slate-350">{val}</span>,
    },
    {
      header: 'System Password',
      accessor: 'password_plain',
      render: (val, row) => <span className="font-mono text-xs text-slate-350">{row.password_plain || '—'}</span>,
    },
    {
      header: 'System Role',
      accessor: 'role',
      render: (val) => {
        let label = val;
        let color = 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
        if (val === 'admin') {
          label = 'Admin';
          color = 'bg-red-500/10 text-amber-400 border border-amber-500/20';
        } else if (val === 'manager') {
          label = 'Manager';
          color = 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
        } else if (val === 'employee') {
          label = 'Employee';
          color = 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
        }
        return (
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${color}`}>
            {label.toUpperCase()}
          </span>
        );
      },
    },
    ...(user?.role === 'admin' ? [{
      header: 'Actions',
      accessor: 'id',
      render: (val, row) => {
        const isSelf = parseInt(val) === user?.id;
        return (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleResetPassword(val)}
              className="p-1.5 rounded-lg transition-colors text-amber-400 hover:text-amber-300 hover:bg-amber-500/15 cursor-pointer"
              title="Reset user password"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleDeleteUser(val)}
              disabled={isSelf}
              className={`p-1.5 rounded-lg transition-colors flex items-center justify-center ${isSelf ? 'opacity-30 cursor-not-allowed text-slate-650' : 'text-red-400 hover:text-red-300 hover:bg-red-500/15 cursor-pointer'}`}
              title={isSelf ? 'Cannot delete your own active session' : 'Remove user login access'}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      },
    }] : [])
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">User & Directory Management</h1>
            <p className="text-xs text-slate-400">View employees and configure login profile access</p>
          </div>
        </div>
        
        {/* Header Action Buttons */}
        {activeTab === 'employees' ? (
          (user?.role === 'super_admin' || user?.role === 'it_admin' || user?.role === 'inventory_manager' || user?.role === 'dept_manager') && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-lg transition-colors shadow-lg shadow-cyan-500/20 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Employee
            </button>
          )
        ) : (
          isSystemAdmin && (
            <button
              onClick={() => setUserModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-lg transition-colors shadow-lg shadow-cyan-500/20 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add User Account
            </button>
          )
        )}
      </div>

      {/* Tab Switcher (Admin Only) */}
      {isSystemAdmin && (
        <div className="flex border-b border-slate-800">
          <button
            onClick={() => setActiveTab('employees')}
            className={`px-5 py-3 text-sm font-semibold transition-all border-b-2 cursor-pointer ${activeTab === 'employees' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            Physical Employees
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`px-5 py-3 text-sm font-semibold transition-all border-b-2 cursor-pointer ${activeTab === 'users' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            System Login Accounts
          </button>
        </div>
      )}

      {activeTab === 'employees' ? (
        <>
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search by name, ID, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-navy-800 border border-slate-700/50 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors"
              />
            </div>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="px-3 py-2 bg-navy-800 border border-slate-700/50 rounded-lg text-sm text-slate-300 focus:outline-none focus:border-cyan-500/50 transition-colors min-w-[180px] cursor-pointer"
            >
              <option value="">All Departments</option>
              <option value="IT">IT Department</option>
              <option value="Operations">Operations</option>
              <option value="Administration">Administration</option>
              <option value="Security">Security</option>
              <option value="Engineering">Engineering</option>
              <option value="Finance">Finance</option>
              <option value="HR">Human Resources</option>
            </select>
          </div>

          {/* Table */}
          <DataTable
            columns={employeeColumns}
            data={employees}
            loading={loading}
            emptyMessage="No employees found"
            onRowClick={(row) => navigate(`/employees/${row.id}`)}
            pagination={{
              page,
              totalPages,
              onPageChange: setPage,
            }}
          />
        </>
      ) : (
        /* Users Accounts list */
        <DataTable
          columns={userColumns}
          data={users}
          loading={usersLoading}
          emptyMessage="No system login accounts found"
          pagination={null}
        />
      )}

      {/* Add Employee Modal */}
      <AddEmployeeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => setRefreshTrigger(prev => prev + 1)}
      />

      {/* Add User Modal */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-navy-900 border border-slate-700/50 rounded-2xl w-full max-w-md shadow-2xl p-6 relative">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-cyan-400" />
              Register New System Account
            </h3>
            
            {userError && (
              <div className="mb-4 p-2 bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center rounded-lg">
                {userError}
              </div>
            )}

            <form onSubmit={handleAddUserSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1.5 font-semibold uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Enter name"
                  value={userFullName}
                  onChange={(e) => setUserFullName(e.target.value)}
                  className="w-full px-3 py-2 bg-navy-950/60 border border-slate-700/50 rounded-lg text-white outline-none focus:border-cyan-500/50"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5 font-semibold uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="name@aai.gov.in"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-navy-950/60 border border-slate-700/50 rounded-lg text-white outline-none focus:border-cyan-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5 font-semibold uppercase tracking-wider">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={userPassword}
                    onChange={(e) => setUserPassword(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-navy-950/60 border border-slate-700/50 rounded-lg text-white outline-none focus:border-cyan-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5 font-semibold uppercase tracking-wider">Assign System Role</label>
                <select
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value)}
                  className="w-full px-3 py-2 bg-navy-950/60 border border-slate-700/50 rounded-lg text-slate-300 outline-none focus:border-cyan-500/50 cursor-pointer"
                >
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="employee">Employee</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2 bg-navy-800 hover:bg-navy-750 text-slate-300 font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={userSubmitting}
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-55 text-white font-bold rounded-lg cursor-pointer"
                >
                  {userSubmitting ? 'Creating...' : 'Register User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}
