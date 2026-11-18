import { useState, useEffect } from 'react';
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { LayoutDashboard, Package, Users, Brain, FileText, BarChart3, Bell, Settings, ChevronLeft, ChevronRight, LogOut, Plane, FolderOpen, ChevronDown, ChevronUp, ClipboardCheck, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

const CATEGORIES = [
  { id: 1, label: '🖥 Desktop' },
  { id: 2, label: '🖥 Desktop All in One' },
  { id: 3, label: '🖨 Mono Printer' },
  { id: 4, label: '🖨 MF Machine' },
  { id: 5, label: '📠 Scanner' },
  { id: 6, label: '🔋 UPS' },
  { id: 7, label: '🔒 Biometric Machine' },
];

const getNavItems = (role) => {
  if (role === 'employee') {
    return [
      { path: '/user/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { path: '/settings', icon: Settings, label: 'Settings' },
    ];
  }

  const dashboardPath = role === 'admin' ? '/admin/dashboard' : '/manager/dashboard';

  const items = [
    { path: dashboardPath, icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/assets', icon: Package, label: 'Inventory', hasCategories: true },
    { path: '/requests', icon: ClipboardCheck, label: 'Approvals' },
    { path: '/ai-insights', icon: Brain, label: 'Analytics' },
    { path: '/categories', icon: FolderOpen, label: 'Categories' },
    { path: '/assets/import', icon: Upload, label: 'Excel Import' },
    { path: '/reports', icon: BarChart3, label: 'Print Report' },
  ];

  if (role === 'admin') {
    items.push({ path: '/audit-log', icon: FileText, label: 'Audit Log' });
  }

  items.push(
    { path: '/employees', icon: Users, label: 'User Management' },
    { path: '/notifications', icon: Bell, label: 'Notifications' },
    { path: '/settings', icon: Settings, label: 'Settings' },
  );

  return items;
};

export default function Sidebar({ collapsed, onToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [pendingCount, setPendingCount] = useState(0);
  const [inventoryOpen, setInventoryOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  useEffect(() => {
    if (!user || user.role === 'employee') return;
    api.get('/requests')
      .then(r => {
        const list = r?.data || r?.requests || [];
        if (Array.isArray(list)) {
          setPendingCount(list.filter(item => item.status?.includes('PENDING')).length);
        }
      })
      .catch(() => {});
  }, [user]);

  const activeCatId = searchParams.get('category_id');
  const items = getNavItems(user?.role);

  return (
    <aside className={`fixed left-0 top-0 h-screen flex flex-col transition-all duration-300 z-40 ${collapsed ? 'w-[72px]' : 'w-64'}`}
      style={{ background: '#080d1a', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
      
      {/* Brand */}
      <div className="flex items-center gap-3 px-4 h-16 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(0,229,204,0.15)' }}>
          <Plane className="w-5 h-5" style={{ color: '#00e5cc' }} />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-sm font-bold text-white leading-tight">Airports Authority of India</h1>
            <p className="text-[10px] leading-tight" style={{ color: 'rgba(255,255,255,0.4)' }}>AI Intelligent Platform</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {items.map(({ path, icon: Icon, label, hasCategories }) => {
          if (hasCategories) {
            return (
              <div key="inventory" className="space-y-0.5">
                <button onClick={() => setInventoryOpen(!inventoryOpen)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 group relative cursor-pointer"
                  style={{ color: 'rgba(255,255,255,0.55)' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,229,204,0.08)'; e.currentTarget.style.color = 'rgba(255,255,255,0.85)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.55)'; }}>
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {!collapsed && <span className="text-sm font-medium flex-1 text-left">{label}</span>}
                  {!collapsed && (inventoryOpen ? <ChevronUp className="w-3.5 h-3.5" style={{ color: 'rgba(255,255,255,0.35)' }} /> : <ChevronDown className="w-3.5 h-3.5" style={{ color: 'rgba(255,255,255,0.35)' }} />)}
                </button>
                {!collapsed && inventoryOpen && (
                  <div className="ml-5 pl-3 space-y-0.5" style={{ borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
                    {CATEGORIES.map(cat => {
                      const isActive = activeCatId === String(cat.id);
                      return (
                        <NavLink key={cat.id} to={`/assets?category_id=${cat.id}`}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs transition-all duration-150"
                          style={{ color: isActive ? '#00e5cc' : 'rgba(255,255,255,0.45)', fontWeight: isActive ? 600 : 400, background: isActive ? 'rgba(0,229,204,0.08)' : 'transparent' }}>
                          <span>{cat.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <NavLink key={path + label} to={path}
              className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 group relative`}
              style={({ isActive }) => ({
                color: isActive ? '#00e5cc' : 'rgba(255,255,255,0.55)',
                background: isActive ? 'rgba(0,229,204,0.12)' : 'transparent',
                borderLeft: isActive ? '3px solid #00e5cc' : '3px solid transparent',
              })}
              onMouseEnter={e => { if (!e.currentTarget.style.borderLeftColor || e.currentTarget.style.borderLeftColor === 'transparent') { e.currentTarget.style.background = 'rgba(0,229,204,0.08)'; e.currentTarget.style.color = 'rgba(255,255,255,0.85)'; } }}
              onMouseLeave={e => { const isAct = e.currentTarget.style.borderLeftColor === 'rgb(0, 229, 204)'; if (!isAct) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.55)'; } }}>
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!collapsed && <span className="text-sm font-medium">{label}</span>}

              {!collapsed && label === 'Approvals' && pendingCount > 0 && (
                <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse-glow">{pendingCount}</span>
              )}
              {collapsed && label === 'Approvals' && pendingCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" />
              )}
              {collapsed && (
                <div className="absolute left-full ml-2 px-2 py-1 text-white text-xs rounded-md shadow-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50"
                  style={{ background: '#0f1629' }}>
                  {label}{label === 'Approvals' && pendingCount > 0 ? ` (${pendingCount})` : ''}
                </div>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User */}
      <div className="p-3 space-y-2" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        {!collapsed && user && (
          <div className="px-2 py-2">
            <p className="text-sm font-medium text-white truncate">{user.full_name}</p>
            <p className="text-[10px] uppercase tracking-wider" style={{ color: '#00e5cc' }}>{user.role?.replace(/_/g, ' ')}</p>
          </div>
        )}
        <div className="flex items-center gap-1">
          <button onClick={onToggle} className="flex-1 p-2 rounded-lg transition-colors cursor-pointer" style={{ color: 'rgba(255,255,255,0.45)' }}>
            {collapsed ? <ChevronRight className="w-4 h-4 mx-auto" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <button onClick={handleLogout} className="p-2 rounded-lg hover:text-red-400 transition-colors cursor-pointer" style={{ color: 'rgba(255,255,255,0.45)' }} title="Logout">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
