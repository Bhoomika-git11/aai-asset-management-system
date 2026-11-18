import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Send, Sparkles, Bot, User, Terminal, CheckCircle2, AlertOctagon } from 'lucide-react';
import api from '../services/api';

const SUGGESTIONS = [
  'Who has Dell laptops?',
  'Show all assets under repair',
  'Which printers expire next month?',
  'What assets are in room 304?',
  'Show laptops older than 5 years',
  'How many UPS units do we have?',
  'List all assets in ATC department',
  'Show available monitors',
];

const QUICK_ACTIONS = [
  { label: '🔍 Search Dell Laptops', query: 'who has Dell laptops?' },
  { label: '🛠️ Assets Under Repair', query: 'show all assets under repair' },
  { label: '⏰ Warranty Expiring', query: 'which assets have warranty expiring?' },
  { label: '📊 Asset Summary', query: 'give me an asset summary' },
  { label: '💻 Old Laptops', query: 'show laptops older than 5 years' },
  { label: '🖨️ All Printers', query: 'list all printers' },
  { label: '🏢 ATC Assets', query: 'what assets are in ATC department?' },
  { label: '📦 Available Stock', query: 'show available assets' },
];

export default function AICopilotPage() {
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      content: "Hello! I'm the AAI Asset Intelligence Copilot. Ask me anything about your IT assets, employees, departments, or inventory. Try asking 'Who has Dell laptops?' or 'Show assets under repair'.",
      toolCalls: []
    }
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [executingTool, setExecutingTool] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, executingTool]);

  const sendMessage = async (text) => {
    const q = text || input.trim();
    if (!q || sending) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: q }]);
    setSending(true);
    setExecutingTool(null);
    try {
      const res = await api.post('/ai/chat', { message: q });
      const calls = res.data?.tool_calls || [];

      // If there are tool calls, simulate the execution trace delay
      if (calls.length > 0) {
        for (const call of calls) {
          setExecutingTool({ ...call, status: 'running' });
          await new Promise(resolve => setTimeout(resolve, 800));
          setExecutingTool({ ...call, status: 'completed' });
          await new Promise(resolve => setTimeout(resolve, 400));
        }
      }

      setExecutingTool(null);

      const reply = res.data?.response || res.data?.message || res.response || res.message || 'No response returned.';
      setMessages(prev => [...prev, { role: 'ai', content: reply, toolCalls: calls }]);
    } catch (err) {
      setExecutingTool(null);
      setMessages(prev => [...prev, { role: 'ai', content: `Sorry, I encountered an error: ${err.message}`, toolCalls: [] }]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="h-[calc(100vh-7rem)] flex gap-4 font-display">
      {/* Left Panel - Quick Actions */}
      <div className="w-72 flex-shrink-0 bg-navy-900 border border-slate-700/30 rounded-2xl p-4 flex flex-col shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white">Quick Actions</h3>
        </div>
        <div className="space-y-1 flex-1 overflow-y-auto pr-1">
          {QUICK_ACTIONS.map((a, i) => (
            <button
              key={i}
              onClick={() => sendMessage(a.query)}
              disabled={sending}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-navy-800 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              {a.label}
            </button>
          ))}
        </div>
        <div className="border-t border-slate-700/20 pt-3 mt-3">
          <p className="text-[10px] text-slate-500 leading-relaxed">
            AI Copilot parses your natural language input, plans tool execution schemas, and queries the database.
          </p>
        </div>
      </div>

      {/* Right Panel - Chat */}
      <div className="flex-1 bg-navy-900 border border-slate-700/30 rounded-2xl flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-5 py-3 border-b border-slate-700/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center">
              <Brain className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">AI Asset Copilot</h2>
              <p className="text-[10px] text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Autonomous Agent Mode
              </p>
            </div>
          </div>
        </div>

        {/* Suggestion Chips */}
        {messages.length <= 1 && (
          <div className="px-5 py-3 border-b border-slate-700/20">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Try asking</p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(s)}
                  disabled={sending}
                  className="px-2.5 py-1 rounded-full text-[10px] bg-navy-800 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 border border-slate-700/30 transition-colors cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages list */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'ai' ? 'bg-cyan-500/10' : 'bg-purple-500/10'}`}>
                {msg.role === 'ai' ? <Bot className="w-4 h-4 text-cyan-400" /> : <User className="w-4 h-4 text-purple-400" />}
              </div>
              <div className="max-w-[75%] space-y-2">
                {/* Render tool trace first (if any) */}
                {msg.role === 'ai' && msg.toolCalls && msg.toolCalls.map((tc, idx) => (
                  <div key={idx} className="font-mono text-xs bg-navy-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2 text-slate-300 shadow-inner">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Tool Executed</span>
                      </div>
                      <span className="text-white font-bold">{tc.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Arguments: <span className="text-cyan-600 font-bold">{JSON.stringify(tc.arguments || {})}</span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-800/60 text-[10px]">
                      <span className="text-slate-500">Status:</span>
                      <span className={`font-bold uppercase ${tc.result === 'success' ? 'text-emerald-400' : tc.result === 'refused' ? 'text-red-400' : 'text-amber-400'}`}>
                        {tc.result}
                      </span>
                    </div>
                  </div>
                ))}

                {/* Natural language response */}
                <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === 'ai' ? 'bg-navy-800 text-slate-200 border border-slate-800' : 'bg-cyan-500/10 border border-cyan-500/20 text-white'}`}>
                  <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
                </div>
              </div>
            </div>
          ))}

          {/* Active Tool Execution Trace */}
          <AnimatePresence>
            {executingTool && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="flex gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-cyan-500/10 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-cyan-400 animate-pulse" />
                </div>
                <div className="max-w-[75%] font-mono text-xs bg-navy-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2 text-slate-300 shadow-inner">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Planning Execution</span>
                    </div>
                    <span className="text-white font-bold">{executingTool.name}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Arguments: <span className="text-cyan-600 font-bold">{JSON.stringify(executingTool.arguments || {})}</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-800/60 text-[10px]">
                    <span className="text-slate-500">Status:</span>
                    <span className="text-cyan-400 font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping" />
                      Executing...
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Standard loading indicator */}
          {sending && !executingTool && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-cyan-500/10 flex items-center justify-center">
                <Bot className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="bg-navy-800 rounded-2xl px-4 py-3 flex gap-1 items-center border border-slate-800">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <div className="px-5 py-3 border-t border-slate-700/30 bg-navy-950/20">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Ask about your assets, e.g. Who has Dell laptops?"
              disabled={sending}
              className="flex-1 bg-navy-850 border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-500/50 transition-colors disabled:opacity-50"
            />
            <button
              onClick={() => sendMessage()}
              disabled={sending || !input.trim()}
              className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center shadow-lg shadow-cyan-500/20"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
