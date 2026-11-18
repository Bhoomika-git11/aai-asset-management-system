import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plane, Mail, Lock, Eye, EyeOff, ShieldCheck, Users, UserCheck, ArrowLeft, Sun, Moon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import AircraftBackground from '../components/common/AircraftBackground';

const THEMES = {
  admin: {
    text: 'text-amber-400',
    dayText: 'text-amber-600',
    border: 'border-amber-500/30',
    button: 'bg-amber-600 hover:bg-amber-700 text-white shadow-lg shadow-amber-600/20',
    title: 'AAI Admin Portal', desc: 'Restricted Access — Authorized Personnel Only',
    placeholder: 'admin@aai.gov.in', badge: 'Admin Control Center',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    dayBadgeClass: 'bg-amber-100 text-amber-700 border-amber-300',
    inputFocus: 'focus:border-amber-500/50',
  },
  manager: {
    text: 'text-cyan-400',
    dayText: 'text-cyan-700',
    border: 'border-cyan-500/30',
    button: 'bg-cyan-600 hover:bg-cyan-700 text-white shadow-lg shadow-cyan-600/20',
    title: 'AAI Manager Portal', desc: 'Asset Management System',
    placeholder: 'inventory@aai.gov.in', badge: 'Manager Access',
    badgeClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    dayBadgeClass: 'bg-cyan-100 text-cyan-700 border-cyan-300',
    inputFocus: 'focus:border-cyan-500/50',
  },
  employee: {
    text: 'text-emerald-400',
    dayText: 'text-emerald-700',
    border: 'border-emerald-500/30',
    button: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20',
    title: 'AAI Staff Portal', desc: 'View Your Assigned Assets',
    placeholder: 'ravi.kumar@aai.gov.in', badge: 'Staff Access',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    dayBadgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-300',
    inputFocus: 'focus:border-emerald-500/50',
  },
};

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, user } = useAuth();
  const [selectedRole, setSelectedRole] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isDayMode, setIsDayMode] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.role === 'admin') navigate('/admin/dashboard', { replace: true });
      else if (user.role === 'manager') navigate('/manager/dashboard', { replace: true });
      else navigate('/user/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setEmail(THEMES[role].placeholder);
    setPassword('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login(email, password);
      if (!res || !res.success) setError(res?.message || 'Invalid credentials.');
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const t = selectedRole ? THEMES[selectedRole] : null;

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-500 ${isDayMode ? 'bg-sky-100' : 'bg-[#050a18]'}`}>
      
      {/* Animated Aircraft & Radar Canvas */}
      <AircraftBackground isDayMode={isDayMode} />

      {/* Top Right Daylight / Dark Mode Switcher */}
      <button
        onClick={() => setIsDayMode(!isDayMode)}
        className={`absolute top-6 right-6 z-20 flex items-center gap-2.5 px-4 py-2 rounded-full border text-xs font-bold backdrop-blur-md transition-all duration-300 cursor-pointer shadow-lg hover:scale-105 ${
          isDayMode
            ? 'bg-white/80 border-slate-300 text-slate-800 shadow-sky-500/20 hover:bg-white'
            : 'bg-slate-900/80 border-slate-700/60 text-slate-200 shadow-cyan-500/20 hover:bg-slate-800'
        }`}
      >
        {isDayMode ? (
          <>
            <Sun className="w-4 h-4 text-amber-500 animate-spin-slow" />
            <span>Daylight Flight Mode</span>
          </>
        ) : (
          <>
            <Moon className="w-4 h-4 text-cyan-400" />
            <span>Night ATC Operations</span>
          </>
        )}
      </button>

      <div className="relative w-full max-w-4xl z-10 flex flex-col items-center">
        {/* Logo Header */}
        <div className="text-center mb-8">
          <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl shadow-xl mb-4 transition-all duration-300 ${
            isDayMode
              ? 'bg-gradient-to-br from-blue-600 to-sky-500 shadow-blue-500/30'
              : 'bg-gradient-to-br from-cyan-500 to-blue-600 shadow-cyan-500/20'
          }`}>
            <Plane className="w-8 h-8 text-white" />
          </div>
          <h1 className={`text-2xl font-extrabold tracking-tight transition-colors duration-300 ${isDayMode ? 'text-slate-900 drop-shadow-sm' : 'text-white'}`}>
            Airports Authority of India · Indira Gandhi International
          </h1>
          <p className={`text-xs tracking-widest mt-1.5 font-medium transition-colors duration-300 ${isDayMode ? 'text-slate-700' : 'text-slate-400'}`}>
            Choose your access level to sign in to the portal.
          </p>
        </div>

        <AnimatePresence mode="wait">
          {!selectedRole ? (
            <motion.div key="roles" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.5 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-3xl">
              
              {/* Admin Card */}
              <button onClick={() => handleRoleSelect('admin')}
                className={`group p-6 text-left cursor-pointer rounded-2xl border backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 ${
                  isDayMode
                    ? 'bg-white/80 border-slate-200 shadow-xl shadow-slate-200/50 hover:border-amber-500/60 hover:bg-white'
                    : 'glass-card hover:border-amber-500/40'
                }`}>
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <ShieldCheck className={`w-6 h-6 ${isDayMode ? 'text-amber-600' : 'text-amber-400'}`} />
                </div>
                <h3 className={`text-base font-bold mb-2 group-hover:text-amber-500 transition-colors ${isDayMode ? 'text-slate-900' : 'text-white'}`}>
                  Command Center
                </h3>
                <p className={`text-xs leading-relaxed mb-4 ${isDayMode ? 'text-slate-600' : 'text-slate-400'}`}>
                  Full asset management control, audit trails, and approvals authority.
                </p>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isDayMode ? 'text-amber-700' : 'text-amber-400'}`}>
                  Admin Login →
                </span>
              </button>

              {/* Manager Card */}
              <button onClick={() => handleRoleSelect('manager')}
                className={`group p-6 text-left cursor-pointer rounded-2xl border backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 ${
                  isDayMode
                    ? 'bg-white/80 border-slate-200 shadow-xl shadow-slate-200/50 hover:border-cyan-500/60 hover:bg-white'
                    : 'glass-card hover:border-cyan-500/40'
                }`}>
                <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Users className={`w-6 h-6 ${isDayMode ? 'text-cyan-600' : 'text-cyan-400'}`} />
                </div>
                <h3 className={`text-base font-bold mb-2 group-hover:text-cyan-500 transition-colors ${isDayMode ? 'text-slate-900' : 'text-white'}`}>
                  Operations
                </h3>
                <p className={`text-xs leading-relaxed mb-4 ${isDayMode ? 'text-slate-600' : 'text-slate-400'}`}>
                  Create assets, request allocations, and manage regional stores.
                </p>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isDayMode ? 'text-cyan-700' : 'text-cyan-400'}`}>
                  Manager Login →
                </span>
              </button>

              {/* Employee Card */}
              <button onClick={() => handleRoleSelect('employee')}
                className={`group p-6 text-left cursor-pointer rounded-2xl border backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 ${
                  isDayMode
                    ? 'bg-white/80 border-slate-200 shadow-xl shadow-slate-200/50 hover:border-emerald-500/60 hover:bg-white'
                    : 'glass-card hover:border-emerald-500/40'
                }`}>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <UserCheck className={`w-6 h-6 ${isDayMode ? 'text-emerald-600' : 'text-emerald-400'}`} />
                </div>
                <h3 className={`text-base font-bold mb-2 group-hover:text-emerald-500 transition-colors ${isDayMode ? 'text-slate-900' : 'text-white'}`}>
                  Airport Staff
                </h3>
                <p className={`text-xs leading-relaxed mb-4 ${isDayMode ? 'text-slate-600' : 'text-slate-400'}`}>
                  View your assigned hardware and request items.
                </p>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isDayMode ? 'text-emerald-700' : 'text-emerald-400'}`}>
                  Staff Login →
                </span>
              </button>
            </motion.div>
          ) : (
            <motion.div key="login-form" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.4 }}
              className={`p-8 w-full max-w-md rounded-2xl border backdrop-blur-xl transition-all duration-300 ${
                isDayMode
                  ? 'bg-white/90 border-slate-200 shadow-2xl shadow-slate-300/60'
                  : 'glass-card'
              }`}>

              <button onClick={() => { setSelectedRole(null); setError(''); }}
                className={`flex items-center gap-1.5 text-xs mb-6 transition-colors cursor-pointer ${
                  isDayMode ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'
                }`}>
                <ArrowLeft className="w-3.5 h-3.5" /> Back to role selection
              </button>

              <div className="text-center mb-6">
                <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border mb-3 ${
                  isDayMode ? t.dayBadgeClass : t.badgeClass
                }`}>
                  {t.badge}
                </span>
                <h2 className={`text-xl font-bold ${isDayMode ? t.dayText : t.text}`}>{t.title}</h2>
                <p className={`text-xs mt-1 ${isDayMode ? 'text-slate-600' : 'text-slate-400'}`}>{t.desc}</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className={`label-small block mb-1.5 font-semibold ${isDayMode ? 'text-slate-700' : 'text-slate-400'}`}>Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                      className={`w-full !pl-10 py-2.5 rounded-lg border text-sm transition-all outline-none ${
                        isDayMode
                          ? 'bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-blue-500'
                          : 'input-dark ' + t.inputFocus
                      }`} placeholder={t.placeholder} required />
                  </div>
                </div>
                <div>
                  <label className={`label-small block mb-1.5 font-semibold ${isDayMode ? 'text-slate-700' : 'text-slate-400'}`}>Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                      className={`w-full !pl-10 !pr-10 py-2.5 rounded-lg border text-sm transition-all outline-none ${
                        isDayMode
                          ? 'bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-blue-500'
                          : 'input-dark ' + t.inputFocus
                      }`} placeholder="Enter password" required />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && <div className="px-4 py-2.5 rounded-lg bg-red-500/15 border border-red-500/30 text-red-500 text-sm font-medium">{error}</div>}

                <button type="submit" disabled={loading}
                  className={`w-full py-3 rounded-lg font-bold transition-all duration-200 ${t.button} disabled:opacity-50 cursor-pointer`}>
                  {loading ? 'Signing in...' : 'Sign In to Command Center'}
                </button>
              </form>

              <p className={`text-center text-[10px] mt-6 ${isDayMode ? 'text-slate-500' : 'text-slate-500'}`}>
                Enterprise Grade Secure AI Asset Intelligence Platform
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
