import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Package, Users, BarChart3, Brain, X } from 'lucide-react';
import api from '../../services/api';

const quickActions = [
  { label: 'Go to Dashboard', path: '/', icon: BarChart3 },
  { label: 'View All Assets', path: '/assets', icon: Package },
  { label: 'View Employees', path: '/employees', icon: Users },
  { label: 'AI Insights', path: '/ai-insights', icon: Brain },
  { label: 'Add New Asset', path: '/assets/new', icon: Package },
];

export default function CommandPalette({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) { setQuery(''); setResults(null); setTimeout(() => inputRef.current?.focus(), 100); }
  }, [isOpen]);

  useEffect(() => {
    const handler = (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); onClose(); } };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (!query.trim()) { setResults(null); return; }
    const t = setTimeout(() => {
      api.get(`/search?q=${encodeURIComponent(query)}`).then(r => setResults(r.data || r)).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const go = (path) => { navigate(path); onClose(); };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100]">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <div className="flex items-start justify-center pt-[15vh] px-4">
            <motion.div initial={{ opacity: 0, scale: 0.95, y: -20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -20 }} className="relative bg-navy-800 border border-slate-700/50 rounded-xl shadow-2xl w-full max-w-xl overflow-hidden">
              <div className="flex items-center gap-3 px-4 border-b border-slate-700/30">
                <Search className="w-5 h-5 text-slate-400" />
                <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search assets, employees, departments..." className="flex-1 bg-transparent py-4 text-white outline-none placeholder-slate-500" />
                <button onClick={onClose} className="text-slate-500 hover:text-white"><X className="w-4 h-4" /></button>
              </div>

              <div className="max-h-80 overflow-y-auto p-2">
                {!query && (
                  <div>
                    <p className="text-[10px] uppercase text-slate-500 tracking-wider px-2 py-1.5">Quick Actions</p>
                    {quickActions.map(a => (
                      <button key={a.path} onClick={() => go(a.path)} className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-navy-700 transition-colors">
                        <a.icon className="w-4 h-4 text-slate-400" />{a.label}
                      </button>
                    ))}
                  </div>
                )}

                {results && (
                  <>
                    {results.assets?.length > 0 && (
                      <div className="mb-2">
                        <p className="text-[10px] uppercase text-slate-500 tracking-wider px-2 py-1.5">Assets</p>
                        {results.assets.slice(0, 5).map(a => (
                          <button key={a.id} onClick={() => go(`/assets/${a.id}`)} className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-navy-700">
                            <Package className="w-4 h-4 text-cyan-400" />
                            <span className="font-mono text-xs text-cyan-400">{a.asset_id}</span>
                            <span>{a.asset_name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {results.employees?.length > 0 && (
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 tracking-wider px-2 py-1.5">Employees</p>
                        {results.employees.slice(0, 5).map(e => (
                          <button key={e.id} onClick={() => go(`/employees/${e.id}`)} className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-navy-700">
                            <Users className="w-4 h-4 text-emerald-400" />{e.name} — {e.designation}
                          </button>
                        ))}
                      </div>
                    )}
                    {(!results.assets?.length && !results.employees?.length) && <p className="text-center text-slate-500 py-4 text-sm">No results found</p>}
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
