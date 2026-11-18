import { useState, useEffect, useCallback } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import CommandPalette from './CommandPalette';
import { useAuth } from '../../contexts/AuthContext';

export default function DashboardLayout() {
  const { isAuthenticated, loading } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const handler = (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setCmdOpen(v => !v); } if (e.key === 'Escape') setCmdOpen(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  if (loading) return <div className="h-screen flex items-center justify-center bg-navy-950"><div className="flex gap-1.5"><div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" /><div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{animationDelay:'150ms'}} /><div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{animationDelay:'300ms'}} /></div></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <div className="h-screen flex bg-navy-950 overflow-hidden">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <div className={`flex-1 flex flex-col transition-all duration-300 ${collapsed ? 'ml-[72px]' : 'ml-64'}`}>
        <Navbar onSearchOpen={() => setCmdOpen(true)} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
      <CommandPalette isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}
