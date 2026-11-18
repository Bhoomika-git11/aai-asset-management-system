import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function DataTable({ columns = [], data = [], loading, emptyMessage = 'No records found', onRowClick, pagination }) {
  const { page = 1, totalPages = 1, onPageChange } = pagination || {};

  if (loading) {
    return (
      <div className="table-container overflow-hidden">
        <div className="animate-pulse">
          <div className="h-12 table-header" />
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-14 flex items-center gap-4 px-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
              {columns.map((_, j) => <div key={j} className="h-4 rounded flex-1" style={{ background: 'rgba(255,255,255,0.06)' }} />)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="table-container p-12 text-center">
        <p style={{ color: 'rgba(255,255,255,0.4)' }}>{emptyMessage}</p>
      </div>
    );
  }

  const renderCell = (col, row, i) => {
    if (col.render) {
      const val = col.render(row[col.accessor], row, i);
      return val;
    }
    const raw = row[col.accessor];
    if (raw === null || raw === undefined || raw === '') {
      return <span className="table-cell-na">N/A</span>;
    }
    return raw;
  };

  return (
    <div className="table-container overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="table-header">
              {columns.map((col, i) => (
                <th key={i} className="px-4 py-3 text-left whitespace-nowrap"
                  style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.45)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={row.id || i} onClick={() => onRowClick && onRowClick(row)}
                className="table-row"
                style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: onRowClick ? 'pointer' : 'default' }}>
                {columns.map((col, j) => (
                  <td key={j} className="px-4 py-3 text-sm whitespace-nowrap" style={{ color: 'rgba(255,255,255,0.85)' }}>
                    {renderCell(col, row, i)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pagination && totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Page {page} of {totalPages}</span>
          <div className="flex gap-1">
            <button onClick={() => onPageChange(page - 1)} disabled={page <= 1}
              className="p-1.5 rounded-lg transition-colors disabled:opacity-30 cursor-pointer"
              style={{ background: '#0f1629', color: 'rgba(255,255,255,0.55)' }}>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}
              className="p-1.5 rounded-lg transition-colors disabled:opacity-30 cursor-pointer"
              style={{ background: '#0f1629', color: 'rgba(255,255,255,0.55)' }}>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
