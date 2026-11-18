import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileSpreadsheet, ArrowLeft, Upload, Check, AlertTriangle, 
  Play, FileText, Download, Loader2, Sparkles, AlertCircle 
} from 'lucide-react';
import api from '../services/api';

export default function ImportAssetsPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Upload, 2: Map, 3: Progress, 4: Results
  
  // File state
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  // Mapping state
  const [serverFilepath, setServerFilepath] = useState('');
  const [sheets, setSheets] = useState([]);
  const [onDuplicateSerial, setOnDuplicateSerial] = useState('flag');
  
  // Job state
  const [jobId, setJobId] = useState(null);
  const [jobStatus, setJobStatus] = useState(null);
  
  // Results state
  const [summaryData, setSummaryData] = useState(null);
  const [activeTab, setActiveTab] = useState('imported'); // imported | conflicts | skipped
  const [resolvingConflictId, setResolvingConflictId] = useState(null);

  // Poll job status
  useEffect(() => {
    if (step !== 3 || !jobId) return;

    let pollInterval = setInterval(async () => {
      try {
        const res = await api.get(`/imports/${jobId}/status`);
        if (res.success && res.data) {
          setJobStatus(res.data);
          
          if (res.data.status === 'completed' || res.data.status === 'failed') {
            clearInterval(pollInterval);
            fetchSummary();
          }
        }
      } catch (err) {
        console.error('Error polling status:', err);
      }
    }, 1500);

    return () => clearInterval(pollInterval);
  }, [step, jobId]);

  const fetchSummary = async () => {
    try {
      const res = await api.get(`/imports/${jobId}/summary`);
      if (res.success && res.data) {
        setSummaryData(res.data);
        setStep(4);
      } else {
        setError('Failed to fetch job summary.');
      }
    } catch (err) {
      setError('Error fetching job summary: ' + err.message);
    }
  };

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setFileName(selectedFile.name);
    setError('');

    // Automatically trigger upload & preview parsing
    setUploading(true);
    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const res = await api.upload('/imports/preview', formData);
      if (res.success) {
        setServerFilepath(res.filepath);
        // Initialize sheet configuration mappings
        const initialSheets = res.sheets.map(sheet => ({
          name: sheet.name,
          import: true,
          type: sheet.detectedType, // 'combined' | 'device'
          categoryId: sheet.detectedCategory,
          rowCount: sheet.rowCount,
          headers: sheet.headers
        }));
        setSheets(initialSheets);
        setStep(2);
      } else {
        setError(res.message || 'Failed to parse file structure.');
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error uploading file.');
    } finally {
      setUploading(false);
    }
  };

  const handleStartImport = async () => {
    setError('');
    const activeConfigs = sheets.map(s => ({
      name: s.name,
      import: s.import,
      type: s.type,
      categoryId: Number(s.categoryId)
    }));

    try {
      const res = await api.post('/imports/start', {
        filepath: serverFilepath,
        filename: fileName,
        sheet_configs: activeConfigs,
        on_duplicate_serial: onDuplicateSerial
      });

      if (res.success) {
        if (res.jobId) {
          setJobId(res.jobId);
          setJobStatus({ status: 'pending', total_rows: 0, processed_rows: 0 });
          setStep(3);
        } else {
          // Submitted for approval
          setStep(1);
          setFile(null);
          setFileName('');
          alert(res.message || 'Import submitted for approval.');
        }
      } else {
        setError(res.message || 'Failed to initiate import.');
      }
    } catch (err) {
      setError(err.message || 'Error starting batch import.');
    }
  };

  const handleResolveConflict = async (conflictId, action) => {
    setResolvingConflictId(conflictId);
    try {
      const res = await api.post(`/imports/conflicts/${conflictId}/resolve`, { action });
      if (res.success) {
        // Update local conflicts list
        setSummaryData(prev => ({
          ...prev,
          conflicts: prev.conflicts.map(c => 
            c.id === Number(conflictId) 
              ? { ...c, resolved: 1, resolution_action: action } 
              : c
          )
        }));
      } else {
        alert(res.message || 'Failed to resolve conflict');
      }
    } catch (err) {
      alert(err.message || 'Error resolving conflict');
    } finally {
      setResolvingConflictId(null);
    }
  };

  const handleDownloadReport = () => {
    window.open(`${api.get(`/imports/${jobId}/report`).url || `${import.meta.env.VITE_API_URL || ''}/api/v1/imports/${jobId}/report`}`);
  };

  const handleDownloadCSV = () => {
    if (!jobId) return;
    const token = localStorage.getItem('token');
    
    fetch(`${import.meta.env.VITE_API_URL || ''}/api/v1/imports/${jobId}/report`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    .then(res => res.blob())
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Import_Report_${jobId}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    })
    .catch(err => console.error('Download report error:', err));
  };

  const resetImporter = () => {
    setStep(1);
    setFile(null);
    setFileName('');
    setSheets([]);
    setJobId(null);
    setJobStatus(null);
    setSummaryData(null);
    setError('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6 max-w-5xl mx-auto font-display text-slate-100 pb-12"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-5">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/assets')}
            className="p-2 rounded-lg bg-navy-900 border border-slate-700/30 text-slate-400 hover:text-white hover:border-slate-600 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-6 h-6 text-cyan-400" />
              Enterprise Import Manager
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Streaming multi-sheet parser, natural-key deduplication, and transactional execution
            </p>
          </div>
        </div>
        
        {step > 1 && (
          <button
            onClick={resetImporter}
            className="px-3.5 py-1.5 bg-navy-900 hover:bg-navy-800 border border-slate-750 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Reset Import Wizard
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4.5 h-4.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Step Indicator */}
      <div className="grid grid-cols-4 gap-2 text-center text-xs font-medium text-slate-500">
        {[
          { num: 1, label: 'Upload File' },
          { num: 2, label: 'Sheet Configurations' },
          { num: 3, label: 'Streaming Process' },
          { num: 4, label: 'Review & Resolve' }
        ].map((s) => (
          <div
            key={s.num}
            className={`pb-2 border-b-2 transition-all ${
              step === s.num
                ? 'border-cyan-500 text-cyan-400 font-bold'
                : step > s.num
                ? 'border-slate-700 text-slate-350'
                : 'border-slate-850'
            }`}
          >
            Step {s.num}: {s.label}
          </div>
        ))}
      </div>

      {/* Wizard Steps */}
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="bg-navy-900 border border-slate-800 rounded-2xl p-8 text-center space-y-6 shadow-xl"
          >
            <div className="max-w-md mx-auto p-10 border-2 border-dashed border-slate-750 hover:border-cyan-500/40 rounded-2xl transition-colors relative group bg-navy-950/20">
              {uploading ? (
                <div className="py-6 space-y-3">
                  <Loader2 className="w-10 h-10 text-cyan-400 animate-spin mx-auto" />
                  <p className="text-sm font-semibold text-slate-200">Parsing sheet headers & sizes...</p>
                  <p className="text-xs text-slate-500">This will take a moment...</p>
                </div>
              ) : (
                <>
                  <Upload className="w-12 h-12 text-slate-500 group-hover:text-cyan-400 transition-colors mx-auto mb-4" />
                  <p className="text-sm font-semibold text-white">Choose Excel Workbook File</p>
                  <p className="text-xs text-slate-500 mt-1.5">Supports large multi-sheet .xlsx, .xls formats</p>
                  <input
                    type="file"
                    accept=".xlsx, .xls"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </>
              )}
            </div>

            {fileName && !uploading && (
              <div className="text-xs font-mono text-cyan-400 bg-cyan-950/30 border border-cyan-500/20 inline-block px-4 py-1.5 rounded-full">
                Selected: {fileName}
              </div>
            )}
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="space-y-6"
          >
            {/* Sheet Configurations */}
            <div className="bg-navy-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-850 pb-4">
                <div>
                  <h2 className="text-base font-bold text-white">Select Sheets to Import</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Customize mapping types and destination categories for each worksheet</p>
                </div>
                
                {/* Global duplicates handling */}
                <div className="flex items-center gap-3 bg-navy-950 px-3 py-1.5 rounded-lg border border-slate-800">
                  <span className="text-xs font-medium text-slate-400">Duplicate Serials Strategy:</span>
                  <select
                    value={onDuplicateSerial}
                    onChange={(e) => setOnDuplicateSerial(e.target.value)}
                    className="bg-navy-900 border border-slate-700 text-xs font-semibold rounded px-2.5 py-1 text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="flag">Flag for Review (Default)</option>
                    <option value="reassign">Reassign to New Employee</option>
                    <option value="merge">Merge Details & Owner</option>
                    <option value="ignore">Allow/Create Duplicate</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                {sheets.map((sheet, index) => (
                  <div 
                    key={sheet.name} 
                    className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      sheet.import 
                        ? 'bg-navy-850/30 border-slate-750' 
                        : 'bg-navy-950/20 border-slate-850 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-[200px]">
                      <input
                        type="checkbox"
                        checked={sheet.import}
                        onChange={(e) => {
                          const updated = [...sheets];
                          updated[index].import = e.target.checked;
                          setSheets(updated);
                        }}
                        className="w-4 h-4 text-cyan-500 bg-slate-800 border-slate-700 rounded focus:ring-cyan-500 cursor-pointer"
                      />
                      <div>
                        <div className="text-xs font-bold text-white font-mono">{sheet.name}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">Rows detected: {sheet.rowCount}</div>
                      </div>
                    </div>

                    {sheet.import && (
                      <div className="flex flex-wrap items-center gap-4">
                        {/* Mapping Type Selector */}
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] text-slate-500 uppercase font-semibold">Sheet Mapping Type</label>
                          <select
                            value={sheet.type}
                            onChange={(e) => {
                              const updated = [...sheets];
                              updated[index].type = e.target.value;
                              setSheets(updated);
                            }}
                            className="bg-navy-950 border border-slate-750 text-xs rounded px-2 py-1 text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                          >
                            <option value="combined">Master Employee List (Combined)</option>
                            <option value="device">Device Registry (Single Category)</option>
                          </select>
                        </div>

                        {/* Category Selector (if device) */}
                        {sheet.type === 'device' && (
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] text-slate-500 uppercase font-semibold">Asset Category</label>
                            <select
                              value={sheet.categoryId}
                              onChange={(e) => {
                                const updated = [...sheets];
                                updated[index].categoryId = e.target.value;
                                setSheets(updated);
                              }}
                              className="bg-navy-950 border border-slate-750 text-xs rounded px-2 py-1 text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                            >
                              <option value="1">🖥 Desktop Asset</option>
                              <option value="3">🖨 Printer Asset</option>
                              <option value="5">📠 Scanner Asset</option>
                              <option value="6">🔋 UPS Asset</option>
                            </select>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-850">
                <button
                  onClick={handleStartImport}
                  className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Execute Import Job
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="bg-navy-900 border border-slate-800 rounded-2xl p-8 text-center space-y-6 shadow-xl"
          >
            <div className="py-6 max-w-md mx-auto space-y-4">
              <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mx-auto" />
              <div>
                <h3 className="text-base font-bold text-white">Streaming & Processing Workbook</h3>
                <p className="text-xs text-slate-400 mt-1">Executing bulk inserts inside a SQLite transaction wrapper...</p>
              </div>

              {jobStatus && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-semibold font-mono">
                    <span>PROGRESS</span>
                    <span>
                      {jobStatus.processed_rows} / {jobStatus.total_rows || 'Calculating...'} rows
                    </span>
                  </div>
                  
                  {jobStatus.total_rows > 0 && (
                    <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                      <motion.div
                        className="bg-cyan-500 h-full rounded-full"
                        initial={{ width: 0 }}
                        animate={{ 
                          width: `${Math.min(100, (jobStatus.processed_rows / jobStatus.total_rows) * 100)}%` 
                        }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                  )}
                  
                  <div className="text-[10px] text-slate-500 capitalize">
                    Job Status: <span className="text-cyan-400 font-bold">{jobStatus.status}</span>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {step === 4 && summaryData && (
          <motion.div
            key="step4"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6 animate-fade-in"
          >
            {/* Status alerts */}
            {summaryData.job.status === 'completed' ? (
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs flex items-center gap-2">
                <Check className="w-5 h-5" />
                <span>Import transaction committed successfully. Review detailed logs and resolve flagged conflicts below.</span>
              </div>
            ) : (
              <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                <span>Import execution failed. Error message: {summaryData.job.error_message}</span>
              </div>
            )}

            {/* Counts Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-navy-900 border border-slate-800 rounded-xl">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">New Assets Created</div>
                <div className="text-2xl font-black text-cyan-400 mt-1">{summaryData.job.inserted_count}</div>
                <div className="text-[10px] text-slate-500 mt-1">Unique serials matched</div>
              </div>
              <div className="p-4 bg-navy-900 border border-slate-800 rounded-xl">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Assets Updated</div>
                <div className="text-2xl font-black text-white mt-1">{summaryData.job.updated_count}</div>
                <div className="text-[10px] text-slate-500 mt-1">Merged details / ownership</div>
              </div>
              <div className="p-4 bg-navy-900 border border-slate-800 rounded-xl">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Flagged Conflicts</div>
                <div className={`text-2xl font-black mt-1 ${summaryData.job.flagged_count > 0 ? 'text-amber-500 animate-pulse' : 'text-slate-400'}`}>
                  {summaryData.job.flagged_count}
                </div>
                <div className="text-[10px] text-slate-500 mt-1">Requires manual resolution</div>
              </div>
              <div className="p-4 bg-navy-900 border border-slate-800 rounded-xl">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Rows Skipped</div>
                <div className="text-2xl font-black text-slate-400 mt-1">{summaryData.job.skipped_count}</div>
                <div className="text-[10px] text-slate-500 mt-1">Empty rows or blank errors</div>
              </div>
            </div>

            {/* Logs Tabs */}
            <div className="bg-navy-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-850 pb-3">
                <div className="flex gap-4">
                  {[
                    { id: 'imported', label: `Successful Logs (${summaryData.job.inserted_count + summaryData.job.updated_count})` },
                    { id: 'conflicts', label: `Flagged Conflicts (${summaryData.conflicts.filter(c => c.resolved === 0).length})` },
                    { id: 'skipped', label: `Skipped/Warnings (${summaryData.logs.length})` }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`pb-2.5 text-xs font-bold transition-all relative cursor-pointer ${
                        activeTab === tab.id ? 'text-cyan-400' : 'text-slate-500 hover:text-slate-350'
                      }`}
                    >
                      {tab.label}
                      {activeTab === tab.id && (
                        <motion.div
                          layoutId="activeTabUnderline"
                          className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-400"
                        />
                      )}
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleDownloadCSV}
                  className="px-3 py-1.5 bg-navy-800 hover:bg-navy-750 border border-slate-700/40 text-slate-300 text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Download Full CSV Report
                </button>
              </div>

              {/* Tab Contents */}
              <div className="min-h-[200px]">
                {activeTab === 'imported' && (
                  <div className="text-xs text-slate-400 font-mono space-y-2 bg-navy-950 p-4 rounded-xl border border-slate-850 max-h-[300px] overflow-y-auto">
                    <p className="text-slate-500 italic">Database transactions processed successfully. {summaryData.job.inserted_count} new assets created, {summaryData.job.updated_count} assets updated.</p>
                    <p className="text-[10px] text-cyan-500/80">Check the main inventory list to view all imported items.</p>
                  </div>
                )}

                {activeTab === 'conflicts' && (
                  <div className="space-y-4">
                    {summaryData.conflicts.filter(c => c.resolved === 0).length === 0 ? (
                      <div className="text-center py-8 text-slate-550 italic text-xs">No unresolved conflicts. Excellent!</div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-850 text-slate-500 uppercase text-[9px] tracking-wider">
                              <th className="py-2.5 px-3">Sheet/Row</th>
                              <th className="py-2.5 px-3">Serial No</th>
                              <th className="py-2.5 px-3">New Owner / Asset Details</th>
                              <th className="py-2.5 px-3">Existing Asset</th>
                              <th className="py-2.5 px-3 text-right">Resolve Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {summaryData.conflicts
                              .filter(c => c.resolved === 0)
                              .map((c) => (
                                <tr key={c.id} className="border-b border-slate-850/50 hover:bg-navy-850/20 text-slate-300">
                                  <td className="py-3 px-3 font-mono text-[10px] text-slate-450">
                                    {c.sheet_name}<br />Row {c.row_number}
                                  </td>
                                  <td className="py-3 px-3 font-mono text-amber-400 font-bold">{c.serial_number}</td>
                                  <td className="py-3 px-3">
                                    <div className="font-semibold text-white">{c.asset_name} ({c.brand})</div>
                                    <div className="text-[10px] text-slate-400 mt-0.5">
                                      Employee: {c.employee_name} ({c.employee_designation}), Room: {c.employee_room}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 font-mono text-[11px] text-cyan-400">
                                    {c.existing_asset_id}
                                  </td>
                                  <td className="py-3 px-3 text-right">
                                    <div className="flex justify-end gap-1.5">
                                      <button
                                        disabled={resolvingConflictId !== null}
                                        onClick={() => handleResolveConflict(c.id, 'reassign')}
                                        className="px-2 py-1 bg-cyan-950 border border-cyan-800 hover:bg-cyan-900 text-cyan-400 text-[10px] font-bold rounded cursor-pointer transition-colors"
                                      >
                                        Reassign
                                      </button>
                                      <button
                                        disabled={resolvingConflictId !== null}
                                        onClick={() => handleResolveConflict(c.id, 'merge')}
                                        className="px-2 py-1 bg-emerald-950 border border-emerald-800 hover:bg-emerald-900 text-emerald-400 text-[10px] font-bold rounded cursor-pointer transition-colors"
                                      >
                                        Merge
                                      </button>
                                      <button
                                        disabled={resolvingConflictId !== null}
                                        onClick={() => handleResolveConflict(c.id, 'ignore')}
                                        className="px-2 py-1 bg-slate-800 border border-slate-700 hover:bg-slate-750 text-slate-350 text-[10px] font-bold rounded cursor-pointer transition-colors"
                                      >
                                        Ignore (Dup)
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'skipped' && (
                  <div className="bg-navy-950 p-4 rounded-xl border border-slate-850 font-mono text-[11px] leading-relaxed text-slate-400 max-h-[300px] overflow-y-auto space-y-2">
                    {summaryData.logs.length === 0 ? (
                      <div className="text-slate-550 italic text-center py-4 text-xs">No warning or skipped row logs recorded.</div>
                    ) : (
                      summaryData.logs.map((log) => (
                        <div 
                          key={log.id} 
                          className={
                            log.level === 'error' 
                              ? 'text-red-400' 
                              : log.level === 'warn' 
                              ? 'text-amber-400' 
                              : log.level === 'skip' 
                              ? 'text-slate-500' 
                              : 'text-slate-400'
                          }
                        >
                          [{log.level.toUpperCase()}] Sheet '{log.sheet_name}' Row {log.row_number}: {log.message}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
