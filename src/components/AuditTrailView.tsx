import React, { useState, useEffect, useRef } from 'react';
import { Terminal, ChevronDown, ChevronRight, CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';
import { LogEntry } from '../types';

interface AuditTrailViewProps {
  logs: LogEntry[];
  onClearLogs: () => void;
}

export const AuditTrailView: React.FC<AuditTrailViewProps> = ({ logs, onClearLogs }) => {
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({});
  const [filterAgent, setFilterAgent] = useState<string>('all');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const toggleExpand = (id: string) => {
    setExpandedLogIds(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const filteredLogs = logs.filter(log => {
    if (filterAgent === 'all') return true;
    return log.agentName === filterAgent;
  });

  const getLogIcon = (type: LogEntry['type']) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-rose-400" />;
      case 'warning':
      case 'validation':
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      case 'step':
        return <Terminal className="w-4 h-4 text-indigo-400" />;
      case 'info':
      default:
        return <Info className="w-4 h-4 text-sky-400" />;
    }
  };

  const getLogClasses = (type: LogEntry['type']) => {
    switch (type) {
      case 'success':
        return 'border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-100';
      case 'error':
        return 'border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 text-rose-100';
      case 'warning':
      case 'validation':
        return 'border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 text-amber-100';
      case 'step':
        return 'border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 text-indigo-100';
      case 'info':
      default:
        return 'border-zinc-800 bg-zinc-950/40 hover:bg-zinc-950/60 text-zinc-300';
    }
  };

  return (
    <div className="glass-panel p-5 flex flex-col h-[650px]">
      <div className="flex justify-between items-center pb-4 border-b border-white/5 mb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-indigo-400" />
            Audit Trail & Logs
          </h3>
          <p className="text-xs text-zinc-400">
            Human-readable agent reasoning logs
          </p>
        </div>
        <button 
          onClick={onClearLogs}
          className="text-xs text-zinc-500 hover:text-zinc-300 font-medium px-2 py-1 rounded bg-zinc-900 border border-zinc-800 transition-colors"
        >
          Clear
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1.5 mb-4 bg-zinc-950/80 p-1 rounded-lg border border-white/5 text-xs">
        {['all', 'The Reader', 'The Auditor', 'The Communicator', 'System'].map(agent => (
          <button
            key={agent}
            onClick={() => setFilterAgent(agent)}
            className={`flex-1 py-1.5 px-2 rounded-md font-medium capitalize transition-all ${
              filterAgent === agent 
                ? 'bg-indigo-600 text-white font-semibold shadow' 
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {agent === 'all' ? 'All Logs' : agent.replace('The ', '')}
          </button>
        ))}
      </div>

      {/* Logs Viewport */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto flex flex-col gap-2.5 pr-1 font-mono text-xs"
      >
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-zinc-600 gap-2">
            <Terminal className="w-8 h-8 opacity-40" />
            <span>No logs generated yet.</span>
          </div>
        ) : (
          filteredLogs.map(log => {
            const isExpanded = !!expandedLogIds[log.id];
            const hasDetails = !!log.details;
            
            return (
              <div 
                key={log.id} 
                className={`border rounded-lg transition-all duration-150 flex flex-col overflow-hidden ${getLogClasses(log.type)}`}
              >
                {/* Header */}
                <div 
                  className={`flex items-start gap-2.5 p-3 select-none ${hasDetails ? 'cursor-pointer' : ''}`}
                  onClick={() => hasDetails && toggleExpand(log.id)}
                >
                  <div className="mt-0.5">{getLogIcon(log.type)}</div>
                  
                  <div className="flex-1 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-bold font-sans px-1.5 py-0.5 rounded text-[10px] tracking-wide ${
                        log.agentName === 'The Reader' ? 'bg-blue-950/40 text-blue-300 border border-blue-800/30' :
                        log.agentName === 'The Auditor' ? 'bg-purple-950/40 text-purple-300 border border-purple-800/30' :
                        log.agentName === 'The Communicator' ? 'bg-pink-950/40 text-pink-300 border border-pink-800/30' :
                        'bg-zinc-900 text-zinc-400 border border-zinc-700/30'
                      }`}>
                        {log.agentName}
                      </span>
                      <span className="text-[10px] text-zinc-500 font-medium">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="text-zinc-200 mt-1 leading-relaxed text-[11px] font-sans">
                      {log.message}
                    </div>
                  </div>

                  {hasDetails && (
                    <div className="text-zinc-500 mt-1">
                      {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </div>
                  )}
                </div>

                {/* Collapsible Details */}
                {log.details && isExpanded && (
                  <div className="border-t border-white/5 bg-zinc-950/60 p-3 text-[11px] leading-relaxed text-zinc-400 break-words whitespace-pre-wrap select-text">
                    {log.details.startsWith('{') || log.details.startsWith('[') ? (
                      <pre className="overflow-x-auto text-[10px] font-mono scrollbar-thin text-indigo-300 p-2 rounded bg-black/30">
                        {log.details}
                      </pre>
                    ) : (
                      log.details
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
