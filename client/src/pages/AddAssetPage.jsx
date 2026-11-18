import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Save, Package, Cpu, IndianRupee, MapPin, CheckCircle, UserCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-700/30">
      <div className="w-7 h-7 rounded-lg bg-cyan-500/10 flex items-center justify-center">
        <Icon className="w-3.5 h-3.5 text-cyan-400" />
      </div>
      <h3 className="text-sm font-semibold text-white">{title}</h3>
    </div>
  );
}

function FormField({ label, children, required }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputClass = 'w-full bg-navy-800 border border-slate-700/50 rounded-lg px-3 py-2 text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors';

export default function AddAssetPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category_id: '',
    subcategory: '',
    brand: '',
    model: '',
    serial_number: '',
    mac_address: '',
    ip_address: '',
    os: '',
    ram: '',
    storage: '',
    processor: '',
    purchase_cost: '',
    purchase_date: '',
    vendor: '',
    invoice: '',
    warranty_expiry: '',
    building: '',
    floor: '',
    room_number: '',
    status: 'available',
    assign_now: true,
    assigned_to_name: '',
    assigned_to_email: '',
    assigned_to_mobile: '',
  });

  useEffect(() => {
    api.get('/categories')
      .then((res) => setCategories(res.data || res || []))
      .catch(console.error);
  }, []);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (form.assign_now) {
        if (!form.assigned_to_name.trim()) {
          throw new Error('Assignee Full Name is required');
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(form.assigned_to_email)) {
          throw new Error('Assignee Email ID must be a valid email address');
        }
        const phoneRegex = /^\d{10}$/;
        if (!phoneRegex.test(form.assigned_to_mobile)) {
          throw new Error('Assignee Mobile Number must be exactly 10 digits');
        }
      }

      const payload = {
        ...form,
        purchase_cost: form.purchase_cost ? Number(form.purchase_cost) : null,
        category_id: form.category_id ? Number(form.category_id) : null,
      };

      if (user?.role === 'manager') {
        // Submit to approvals
        await api.post('/approvals', {
          request_type: 'new_asset',
          payload
        });
        setShowSuccess(true);
      } else {
        // Direct insert for Admin
        await api.post('/assets', payload);
        navigate('/assets');
      }
    } catch (err) {
      setError(err.message || 'Failed to submit asset request. Please check all fields.');
    } finally {
      setSaving(false);
    }
  };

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
          onClick={() => navigate('/assets')}
          className="p-2 rounded-lg bg-navy-800 border border-slate-700/50 text-slate-400 hover:text-white hover:border-slate-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-white">Add New Asset</h1>
          <p className="text-xs text-slate-400">Register a new asset in the system</p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
          <SectionHeader icon={Package} title="Basic Information" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Asset Name" required>
              <input type="text" value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="e.g. Dell Latitude 5520" required className={inputClass} />
            </FormField>
            <FormField label="Category" required>
              <select value={form.category_id} onChange={(e) => updateField('category_id', e.target.value)} required className={inputClass}>
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Subcategory">
              <input type="text" value={form.subcategory} onChange={(e) => updateField('subcategory', e.target.value)} placeholder="e.g. Laptop" className={inputClass} />
            </FormField>
            <FormField label="Brand">
              <input type="text" value={form.brand} onChange={(e) => updateField('brand', e.target.value)} placeholder="e.g. Dell" className={inputClass} />
            </FormField>
            <FormField label="Model">
              <input type="text" value={form.model} onChange={(e) => updateField('model', e.target.value)} placeholder="e.g. Latitude 5520" className={inputClass} />
            </FormField>
            <FormField label="Status">
              <select value={form.status} onChange={(e) => updateField('status', e.target.value)} className={inputClass}>
                <option value="available">Available</option>
                <option value="assigned">Assigned</option>
                <option value="under_repair">Under Repair</option>
                <option value="in_storage">In Storage</option>
              </select>
            </FormField>
          </div>
        </div>

        {/* Technical Specs */}
        <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
          <SectionHeader icon={Cpu} title="Technical Specifications" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Serial Number">
              <input type="text" value={form.serial_number} onChange={(e) => updateField('serial_number', e.target.value)} placeholder="e.g. SN-12345678" className={inputClass} />
            </FormField>
            <FormField label="MAC Address">
              <input type="text" value={form.mac_address} onChange={(e) => updateField('mac_address', e.target.value)} placeholder="e.g. AA:BB:CC:DD:EE:FF" className={inputClass} />
            </FormField>
            <FormField label="IP Address">
              <input type="text" value={form.ip_address} onChange={(e) => updateField('ip_address', e.target.value)} placeholder="e.g. 192.168.1.100" className={inputClass} />
            </FormField>
            <FormField label="Operating System">
              <input type="text" value={form.os} onChange={(e) => updateField('os', e.target.value)} placeholder="e.g. Windows 11 Pro" className={inputClass} />
            </FormField>
            <FormField label="RAM">
              <input type="text" value={form.ram} onChange={(e) => updateField('ram', e.target.value)} placeholder="e.g. 16 GB" className={inputClass} />
            </FormField>
            <FormField label="Storage">
              <input type="text" value={form.storage} onChange={(e) => updateField('storage', e.target.value)} placeholder="e.g. 512 GB SSD" className={inputClass} />
            </FormField>
            <FormField label="Processor">
              <input type="text" value={form.processor} onChange={(e) => updateField('processor', e.target.value)} placeholder="e.g. Intel Core i7-1165G7" className={inputClass} />
            </FormField>
          </div>
        </div>

        {/* Purchase Info */}
        <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
          <SectionHeader icon={IndianRupee} title="Purchase Information" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Purchase Cost (₹)">
              <input type="number" value={form.purchase_cost} onChange={(e) => updateField('purchase_cost', e.target.value)} placeholder="e.g. 65000" className={inputClass} />
            </FormField>
            <FormField label="Purchase Date">
              <input type="date" value={form.purchase_date} onChange={(e) => updateField('purchase_date', e.target.value)} className={inputClass} />
            </FormField>
            <FormField label="Vendor">
              <input type="text" value={form.vendor} onChange={(e) => updateField('vendor', e.target.value)} placeholder="e.g. Dell India Pvt Ltd" className={inputClass} />
            </FormField>
            <FormField label="Invoice Number">
              <input type="text" value={form.invoice} onChange={(e) => updateField('invoice', e.target.value)} placeholder="e.g. INV-2024-001" className={inputClass} />
            </FormField>
            <FormField label="Warranty Expiry">
              <input type="date" value={form.warranty_expiry} onChange={(e) => updateField('warranty_expiry', e.target.value)} className={inputClass} />
            </FormField>
          </div>
        </div>

        {/* Location */}
        <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
          <SectionHeader icon={MapPin} title="Location" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Building">
              <input type="text" value={form.building} onChange={(e) => updateField('building', e.target.value)} placeholder="e.g. Terminal 3" className={inputClass} />
            </FormField>
            <FormField label="Floor">
              <input type="text" value={form.floor} onChange={(e) => updateField('floor', e.target.value)} placeholder="e.g. 2nd Floor" className={inputClass} />
            </FormField>
            <FormField label="Room Number">
              <input type="text" value={form.room_number} onChange={(e) => updateField('room_number', e.target.value)} placeholder="e.g. 201-A" className={inputClass} />
            </FormField>
          </div>
        </div>

        {/* Assignment Information */}
        <div className="bg-navy-800 border border-slate-700/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-700/30">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <h3 className="text-sm font-semibold text-white">Assignment Information</h3>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.assign_now}
                onChange={(e) => updateField('assign_now', e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-navy-950 text-cyan-500 focus:ring-cyan-500/30"
              />
              Assign this asset to a person now
            </label>
          </div>

          <AnimatePresence>
            {form.assign_now && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-4 overflow-hidden"
              >
                <FormField label="Assigned To — Full Name" required>
                  <input
                    type="text"
                    value={form.assigned_to_name}
                    onChange={(e) => updateField('assigned_to_name', e.target.value)}
                    placeholder="e.g. Sunil Dutt"
                    required
                    className={inputClass}
                  />
                </FormField>
                <FormField label="Assigned To — Email ID" required>
                  <input
                    type="email"
                    value={form.assigned_to_email}
                    onChange={(e) => updateField('assigned_to_email', e.target.value)}
                    placeholder="e.g. sunil.dutt@aai.gov.in"
                    required
                    className={inputClass}
                  />
                </FormField>
                <FormField label="Assigned To — Mobile Number" required>
                  <input
                    type="text"
                    value={form.assigned_to_mobile}
                    onChange={(e) => updateField('assigned_to_mobile', e.target.value)}
                    placeholder="e.g. 9876543210"
                    required
                    className={inputClass}
                  />
                </FormField>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/assets')}
            className="px-5 py-2 text-sm text-slate-400 hover:text-white border border-slate-700/50 rounded-lg hover:border-slate-600 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors shadow-lg shadow-cyan-500/20"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Create Asset
              </>
            )}
          </button>
        </div>
      </form>

      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-navy-900 border border-slate-700/50 rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl"
            >
              <div className="w-16 h-16 bg-cyan-500/10 text-cyan-400 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Request Submitted</h3>
              <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                Your request to add the asset has been submitted and is currently awaiting administrator review.
              </p>
              <button
                onClick={() => navigate('/assets')}
                className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white font-semibold rounded-lg shadow-lg shadow-cyan-500/20 transition-colors cursor-pointer"
              >
                Back to Assets
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
