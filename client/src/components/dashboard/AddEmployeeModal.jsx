import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Users, CheckCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const inputClass = 'w-full bg-navy-950 border border-slate-700/50 rounded-lg px-3 py-2 text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 transition-colors';

function FormField({ label, children, required }) {
  return (
    <div>
      <label className="block text-[10px] font-semibold text-slate-400 mb-1 uppercase tracking-wider">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      {children}
    </div>
  );
}

export default function AddEmployeeModal({ isOpen, onClose, onSuccess }) {
  const { user } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({
    name: '',
    employee_id: '',
    email: '',
    phone: '',
    designation: '',
    department_id: '',
    joining_date: '',
    office_location: '',
    building: '',
    floor: '',
    room_number: ''
  });

  useEffect(() => {
    if (isOpen) {
      api.get('/departments')
        .then(res => setDepartments(res.data || res || []))
        .catch(console.error);
      setSuccess(false);
      setError('');
      setForm({
        name: '',
        employee_id: '',
        email: '',
        phone: '',
        designation: '',
        department_id: '',
        joining_date: new Date().toISOString().split('T')[0],
        office_location: '',
        building: '',
        floor: '',
        room_number: ''
      });
    }
  }, [isOpen]);

  const updateField = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.employee_id) {
      setError('Name and Employee ID are required');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        department_id: form.department_id ? Number(form.department_id) : null
      };

      if (user?.role === 'manager') {
        await api.post('/approvals', {
          request_type: 'new_user',
          payload
        });
        setSuccess(true);
      } else {
        await api.post('/employees', payload);
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Failed to register employee');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-navy-900 border border-slate-700/50 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden"
        >
          {success ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-cyan-500/10 text-cyan-400 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Request Submitted</h3>
              <p className="text-sm text-slate-400 mb-6">
                Your request to register the employee has been submitted and is currently awaiting administrator review.
              </p>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-cyan-500 hover:bg-cyan-600 text-white font-semibold rounded-lg shadow-lg shadow-cyan-500/20 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-700/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-cyan-400" />
                  <h3 className="font-bold text-white">Add Employee Profile</h3>
                </div>
                <button type="button" onClick={onClose} className="text-slate-400 hover:text-white transition-colors cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4 max-h-[calc(100vh-16rem)] overflow-y-auto">
                {error && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-center">
                    <p className="text-xs text-red-400">{error}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Full Name" required>
                    <input type="text" value={form.name} onChange={e => updateField('name', e.target.value)} placeholder="e.g. Ramesh Chandra" className={inputClass} />
                  </FormField>

                  <FormField label="Employee ID" required>
                    <input type="text" value={form.employee_id} onChange={e => updateField('employee_id', e.target.value)} placeholder="e.g. E-10892" className={inputClass} />
                  </FormField>

                  <FormField label="Email Address">
                    <input type="email" value={form.email} onChange={e => updateField('email', e.target.value)} placeholder="e.g. ramesh@aai.gov.in" className={inputClass} />
                  </FormField>

                  <FormField label="Phone Number">
                    <input type="text" value={form.phone} onChange={e => updateField('phone', e.target.value)} placeholder="e.g. 9876543210" className={inputClass} />
                  </FormField>

                  <FormField label="Designation">
                    <input type="text" value={form.designation} onChange={e => updateField('designation', e.target.value)} placeholder="e.g. Manager (Operations)" className={inputClass} />
                  </FormField>

                  <FormField label="Department">
                    <select value={form.department_id} onChange={e => updateField('department_id', e.target.value)} className={inputClass}>
                      <option value="">Select Department</option>
                      {departments.map(d => (
                        <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label="Joining Date">
                    <input type="date" value={form.joining_date} onChange={e => updateField('joining_date', e.target.value)} className={inputClass} />
                  </FormField>

                  <FormField label="Office Location">
                    <input type="text" value={form.office_location} onChange={e => updateField('office_location', e.target.value)} placeholder="e.g. Main ATC Block" className={inputClass} />
                  </FormField>
                </div>

                <div className="border-t border-slate-700/20 pt-4 mt-2">
                  <h4 className="text-xs font-semibold text-slate-300 mb-3 uppercase tracking-wider">Detailed Location</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField label="Building">
                      <input type="text" value={form.building} onChange={e => updateField('building', e.target.value)} placeholder="e.g. Block A" className={inputClass} />
                    </FormField>
                    <FormField label="Floor">
                      <input type="text" value={form.floor} onChange={e => updateField('floor', e.target.value)} placeholder="e.g. 3rd Floor" className={inputClass} />
                    </FormField>
                    <FormField label="Room Number">
                      <input type="text" value={form.room_number} onChange={e => updateField('room_number', e.target.value)} placeholder="e.g. 301" className={inputClass} />
                    </FormField>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-slate-700/30 flex justify-end gap-3">
                <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-700/50 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-navy-800 transition-colors cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-white text-sm font-semibold rounded-lg shadow-lg shadow-cyan-500/20 transition-colors cursor-pointer">
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      {user?.role === 'manager' ? 'Submit for Approval' : 'Create Profile'}
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
