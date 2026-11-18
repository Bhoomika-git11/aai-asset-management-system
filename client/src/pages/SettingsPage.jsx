import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, User, Lock, Shield, Save, Eye, EyeOff, Plane } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

export default function SettingsPage() {
  const { user } = useAuth();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage(null);
    if (newPassword !== confirmPassword) { setMessage({ type: 'error', text: 'Passwords do not match' }); return; }
    if (newPassword.length < 6) { setMessage({ type: 'error', text: 'Password must be at least 6 characters' }); return; }
    setSaving(true);
    try {
      await api.put('/auth/change-password', { oldPassword, newPassword });
      setMessage({ type: 'success', text: 'Password changed successfully' });
      setOldPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to change password' });
    } finally { setSaving(false); }
  };

  const inputClass = 'w-full bg-navy-700 border border-slate-700/50 rounded-lg px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-500/50 transition-colors';

  return (
    <div className="space-y-6 max-w-2xl">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-slate-400 mt-1">Manage your account and preferences</p>
      </motion.div>

      {/* Profile */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-navy-800 border border-slate-700/50 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/15 flex items-center justify-center"><User className="w-4 h-4 text-cyan-400" /></div>
          <h2 className="text-sm font-semibold text-white">Profile Information</h2>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] uppercase text-slate-500 tracking-wider">Full Name</label>
            <p className="text-sm text-white mt-1">{user?.full_name}</p>
          </div>
          <div>
            <label className="text-[10px] uppercase text-slate-500 tracking-wider">Email</label>
            <p className="text-sm text-white mt-1">{user?.email}</p>
          </div>
          <div>
            <label className="text-[10px] uppercase text-slate-500 tracking-wider">Role</label>
            <p className="text-sm text-cyan-400 mt-1 capitalize">{user?.role?.replace(/_/g, ' ')}</p>
          </div>
          <div>
            <label className="text-[10px] uppercase text-slate-500 tracking-wider">User ID</label>
            <p className="text-sm text-white mt-1 font-mono">{user?.id}</p>
          </div>
        </div>
      </motion.div>

      {/* Change Password */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-navy-800 border border-slate-700/50 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center"><Lock className="w-4 h-4 text-amber-400" /></div>
          <h2 className="text-sm font-semibold text-white">Change Password</h2>
        </div>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="text-xs text-slate-400 block mb-1.5">Current Password</label>
            <div className="relative">
              <input type={showOld ? 'text' : 'password'} value={oldPassword} onChange={e => setOldPassword(e.target.value)} className={inputClass} placeholder="Enter current password" required />
              <button type="button" onClick={() => setShowOld(!showOld)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                {showOld ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1.5">New Password</label>
            <div className="relative">
              <input type={showNew ? 'text' : 'password'} value={newPassword} onChange={e => setNewPassword(e.target.value)} className={inputClass} placeholder="Enter new password" required />
              <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1.5">Confirm New Password</label>
            <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className={inputClass} placeholder="Confirm new password" required />
          </div>
          {message && (
            <div className={`px-4 py-2.5 rounded-lg text-sm ${message.type === 'error' ? 'bg-red-500/15 text-red-400' : 'bg-emerald-500/15 text-emerald-400'}`}>{message.text}</div>
          )}
          <button type="submit" disabled={saving} className="flex items-center gap-2 px-5 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
            <Save className="w-4 h-4" />{saving ? 'Saving...' : 'Update Password'}
          </button>
        </form>
      </motion.div>

      {/* About */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-navy-800 border border-slate-700/50 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-purple-500/15 flex items-center justify-center"><Shield className="w-4 h-4 text-purple-400" /></div>
          <h2 className="text-sm font-semibold text-white">About System</h2>
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 bg-navy-700/30 rounded-lg">
            <Plane className="w-5 h-5 text-cyan-400" />
            <div>
              <p className="text-sm font-semibold text-white">Airports Authority of India</p>
              <p className="text-[10px] text-slate-400">AI Powered Intelligent IT Asset Lifecycle & Inventory Management Platform</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-slate-500">Version:</span> <span className="text-white font-mono">2.0.0</span></div>
            <div><span className="text-slate-500">Organization:</span> <span className="text-white">Airport Authority of India</span></div>
            <div><span className="text-slate-500">Module:</span> <span className="text-white">IT Asset Management</span></div>
            <div><span className="text-slate-500">Architecture:</span> <span className="text-white">React + Express + SQLite</span></div>
            <div><span className="text-slate-500">AI Engine:</span> <span className="text-cyan-400">Rule-based Intelligence</span></div>
            <div><span className="text-slate-500">Security:</span> <span className="text-emerald-400">5-Layer Architecture</span></div>
          </div>
        </div>
      </motion.div>

      {/* Danger Zone (restricted to admin) */}
      {user?.role === 'admin' && <DangerZone />}
    </div>
  );
}

function DangerZone() {
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [wiping, setWiping] = useState(false);
  const [status, setStatus] = useState(null);

  const handleWipe = async (e) => {
    e.preventDefault();
    if (confirmText !== 'DELETE ALL DATA') return;
    setWiping(true);
    setStatus(null);
    try {
      await api.post('/auth/reset-database');
      setStatus({ type: 'success', text: 'System transactional database wiped successfully. Refreshing...' });
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err) {
      setStatus({ type: 'error', text: err.message || 'Failed to wipe database' });
      setWiping(false);
    }
  };

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-red-950/20 border border-red-900/30 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
            <span className="text-red-400 font-bold">⚠️</span>
          </div>
          <h2 className="text-sm font-semibold text-red-400">Danger Zone</h2>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed mb-4">Wipe system database: permanently delete all assets, maintenance records, approvals requests, notifications, and logs. Login user accounts will be retained.</p>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-red-650/20 hover:bg-red-650/30 border border-red-500/30 hover:border-red-500/50 text-red-400 rounded-lg text-xs font-bold transition-all cursor-pointer">
          Delete All Data
        </button>
      </motion.div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-navy-900 border border-red-500/30 rounded-2xl w-full max-w-md shadow-2xl p-6 relative">
            <h3 className="text-base font-bold text-red-400 mb-2 flex items-center gap-2">
              ⚠️ Confirm System Database Wipe
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              This action is highly destructive and cannot be undone. To confirm you wish to wipe the database, please type <span className="font-bold text-white font-mono text-[11px] bg-navy-950 px-2 py-0.5 rounded border border-slate-800">DELETE ALL DATA</span> below.
            </p>

            {status && (
              <div className={`p-2.5 text-xs text-center rounded-lg mb-4 ${status.type === 'error' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
                {status.text}
              </div>
            )}

            <form onSubmit={handleWipe} className="space-y-4">
              <input
                type="text"
                required
                placeholder="Type confirmation phrase"
                value={confirmText}
                onChange={e => setConfirmText(e.target.value)}
                className="w-full bg-navy-950 border border-slate-700/50 rounded-lg px-3 py-2.5 text-xs text-white placeholder-slate-600 outline-none focus:border-red-500/50 transition-colors"
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 bg-navy-800 hover:bg-navy-750 text-slate-350 text-xs font-semibold rounded-lg cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={confirmText !== 'DELETE ALL DATA' || wiping} className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-30 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition-colors cursor-pointer">
                  {wiping ? 'Wiping Database...' : 'Confirm Wipe'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
