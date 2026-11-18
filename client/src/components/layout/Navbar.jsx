import { Search, Bell, Command } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

export default function Navbar({ onSearchOpen }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const initials = user?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U';

  useEffect(() => {
    api.get('/notifications/unread-count').then(r => { if (r.success) setUnread(r.data?.count || 0); }).catch(() => {});
  }, []);

  return (
    <header className="h-14 flex items-center justify-between px-6 flex-shrink-0"
      style={{ background: '#080d1a', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="flex-1" />

      {/* Search */}
      <button onClick={onSearchOpen}
        className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm w-96 max-w-full transition-colors cursor-pointer input-dark"
        style={{ color: 'rgba(255,255,255,0.35)' }}>
        <Search className="w-4 h-4" />
        <span className="flex-1 text-left">Search assets, employees, rooms...</span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] border"
          style={{ background: '#0a0f1e', borderColor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.3)' }}>
          <Command className="w-3 h-3" />K
        </kbd>
      </button>

      {/* Right */}
      <div className="flex-1 flex items-center justify-end gap-4">
        <button onClick={() => navigate('/notifications')} className="relative p-2 rounded-lg transition-colors cursor-pointer" style={{ color: 'rgba(255,255,255,0.55)' }}>
          <Bell className="w-5 h-5" />
          {unread > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full animate-pulse-glow"
              style={{ background: '#00e5cc', boxShadow: '0 0 6px rgba(0,229,204,0.6)' }} />
          )}
        </button>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
            style={{ background: 'rgba(0,229,204,0.15)', border: '1px solid rgba(0,229,204,0.3)', color: '#00e5cc' }}>
            {initials}
          </div>
          <span className="text-sm hidden lg:block" style={{ color: 'rgba(255,255,255,0.75)' }}>{user?.full_name}</span>
        </div>
      </div>
    </header>
  );
}
