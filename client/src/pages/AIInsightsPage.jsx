import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Brain, Lightbulb, AlertTriangle, TrendingUp, IndianRupee, RefreshCw, Activity, Zap } from 'lucide-react';
import api from '../services/api';
import { LoadingFull } from '../components/common/LoadingState';
import { formatCurrency } from '../utils/formatters';

export default function AIInsightsPage() {
  const [loading, setLoading] = useState(true);
  const [insights, setInsights] = useState([]);
  const [replacements, setReplacements] = useState([]);
  const [budget, setBudget] = useState(null);
  const [activeTab, setActiveTab] = useState('insights');

  useEffect(() => {
    Promise.all([
      api.get('/ai/insights').catch(() => ({ data: [] })),
      api.get('/ai/replacement-recommendations').catch(() => ({ data: [] })),
      api.get('/ai/budget-prediction').catch(() => ({ data: null })),
    ]).then(([ins, rep, bud]) => {
      setInsights(ins.data || ins.insights || []);
      setReplacements(rep.data || []);
      setBudget(bud.data || bud);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingFull message="AI Engine Analyzing Assets..." />;

  const tabs = [
    { id: 'insights', label: 'AI Insights', icon: Lightbulb },
    { id: 'replacements', label: 'Replacement Recommendations', icon: RefreshCw },
    { id: 'budget', label: 'Budget Forecast', icon: IndianRupee },
  ];

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
            <Brain className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">AI Asset Intelligence</h1>
            <p className="text-sm text-slate-400">Powered by rule-based analysis engine</p>
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 bg-navy-800 border border-slate-700/50 rounded-xl p-1">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === t.id ? 'bg-navy-700 text-cyan-400' : 'text-slate-400 hover:text-white'}`}>
            <t.icon className="w-4 h-4" />{t.label}
          </button>
        ))}
      </div>

      {/* Insights Tab */}
      {activeTab === 'insights' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(Array.isArray(insights) ? insights : []).map((insight, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-navy-800 border border-slate-700/50 rounded-xl p-4 hover:border-cyan-500/30 transition-colors">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Lightbulb className="w-4 h-4 text-amber-400" />
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{typeof insight === 'string' ? insight : insight.text || insight.message || JSON.stringify(insight)}</p>
              </div>
            </motion.div>
          ))}
          {(!insights || insights.length === 0) && <p className="text-slate-500 col-span-2 text-center py-8">No insights available yet</p>}
        </div>
      )}

      {/* Replacements Tab */}
      {activeTab === 'replacements' && (
        <div className="space-y-3">
          {replacements.length === 0 && <p className="text-slate-500 text-center py-8">No replacement recommendations at this time</p>}
          {replacements.slice(0, 20).map((r, i) => {
            const urgency = r.score >= 70 ? { label: 'Critical', color: 'text-red-400 bg-red-500/15' } : r.score >= 50 ? { label: 'High', color: 'text-amber-400 bg-amber-500/15' } : { label: 'Medium', color: 'text-cyan-400 bg-cyan-500/15' };
            return (
              <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="bg-navy-800 border border-slate-700/50 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-cyan-400">{r.asset_id}</span>
                    <span className="text-sm text-white">{r.asset_name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-400">Score:</span>
                      <span className="font-mono text-sm font-bold text-white">{r.score}</span>
                    </div>
                    <span className={`text-[10px] font-semibold uppercase px-2 py-1 rounded-full ${urgency.color}`}>{urgency.label}</span>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-navy-700 rounded-full overflow-hidden mb-2">
                  <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-red-500 transition-all" style={{ width: `${r.score}%` }} />
                </div>
                {r.reasons && r.reasons.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {r.reasons.map((reason, j) => (
                      <span key={j} className="text-[10px] px-2 py-0.5 rounded-full bg-navy-700 text-slate-400">{reason}</span>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Budget Tab */}
      {activeTab === 'budget' && (
        <div className="space-y-4">
          {budget && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-navy-800 border border-cyan-500/20 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <IndianRupee className="w-6 h-6 text-cyan-400" />
                <div>
                  <p className="text-sm text-slate-400">Estimated Replacement Budget</p>
                  <p className="text-3xl font-bold font-mono text-white">{formatCurrency(budget.totalBudget || budget.total || 0)}</p>
                </div>
              </div>
              {budget.items && budget.items.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Itemized Breakdown</p>
                  {budget.items.slice(0, 15).map((item, i) => (
                    <div key={i} className="flex items-center justify-between py-2 px-3 rounded-lg bg-navy-700/30">
                      <div>
                        <p className="text-xs text-white">{item.asset_name || item.category}</p>
                        <p className="text-[10px] text-slate-500">{item.asset_id || ''}</p>
                      </div>
                      <span className="text-xs font-mono text-emerald-400">{formatCurrency(item.estimated_cost || item.cost || 0)}</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
          {!budget && <p className="text-slate-500 text-center py-8">Budget prediction unavailable</p>}
        </div>
      )}
    </div>
  );
}
