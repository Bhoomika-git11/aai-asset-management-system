const statusConfig = {
  'in use':      { css: 'status-in-use', label: 'In Use', pulse: true },
  'in_use':      { css: 'status-in-use', label: 'In Use', pulse: true },
  'assigned':    { css: 'status-in-use', label: 'In Use', pulse: true },
  'available':   { css: 'status-available', label: 'Available', pulse: true },
  'in store':    { css: 'status-in-storage', label: 'In Store', pulse: false },
  'in_store':    { css: 'status-in-storage', label: 'In Store', pulse: false },
  'in storage':  { css: 'status-in-storage', label: 'In Storage', pulse: false },
  'in_storage':  { css: 'status-in-storage', label: 'In Storage', pulse: false },
  'faulty':      { css: 'status-faulty', label: 'Faulty', pulse: 'fast' },
  'under repair':{ css: 'status-faulty', label: 'Under Repair', pulse: 'fast' },
  'under_repair':{ css: 'status-faulty', label: 'Under Repair', pulse: 'fast' },
  'retired':     { css: 'status-retired', label: 'Retired', pulse: false },
  'disposed':    { css: 'status-retired', label: 'Retired', pulse: false },
};

export default function StatusBadge({ status }) {
  const key = (status || '').toLowerCase().trim();
  const cfg = statusConfig[key] || { css: 'status-in-storage', label: status || 'Unknown', pulse: false };

  const dotClass = cfg.pulse === 'fast'
    ? 'status-dot animate-status-pulse-fast'
    : cfg.pulse
      ? 'status-dot animate-status-pulse'
      : 'status-dot';

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${cfg.css}`}>
      <span className={dotClass} />
      {cfg.label}
    </span>
  );
}
