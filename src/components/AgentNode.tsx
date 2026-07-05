import React from 'react';
import { BookOpen, ShieldCheck, Mail, ArrowRight, UserCheck } from 'lucide-react';
import { WorkflowState } from '../types';

interface AgentNodeProps {
  state: WorkflowState;
}

export const AgentNode: React.FC<AgentNodeProps> = ({ state }) => {
  const { currentStep } = state;

  const getStepStatus = (step: 'reader' | 'auditor' | 'communicator') => {
    switch (step) {
      case 'reader':
        if (currentStep === 'input') return 'idle';
        if (currentStep === 'reader_active') return 'active';
        if (currentStep === 'reader_paused') return 'paused';
        return 'completed';
      case 'auditor':
        if (['input', 'reader_active', 'reader_paused'].includes(currentStep)) return 'idle';
        if (currentStep === 'auditor_active') return 'active';
        if (currentStep === 'auditor_paused') return 'paused';
        return 'completed';
      case 'communicator':
        if (['completed'].includes(currentStep)) return 'completed';
        if (currentStep === 'communicator_active') return 'active';
        return 'idle';
    }
  };

  const getStatusClasses = (status: 'idle' | 'active' | 'paused' | 'completed') => {
    switch (status) {
      case 'active':
        return {
          card: 'border-indigo-500 bg-indigo-950/20 shadow-[0_0_15px_rgba(99,102,241,0.2)]',
          badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
          pulse: 'pulse-indigo',
          icon: 'text-indigo-400'
        };
      case 'paused':
        return {
          card: 'border-amber-500 bg-amber-950/20 shadow-[0_0_15px_rgba(245,158,11,0.2)]',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          pulse: 'pulse-amber',
          icon: 'text-amber-400'
        };
      case 'completed':
        return {
          card: 'border-emerald-500 bg-emerald-950/10 shadow-none',
          badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          pulse: 'pulse-green',
          icon: 'text-emerald-400'
        };
      case 'idle':
      default:
        return {
          card: 'border-zinc-800 bg-zinc-900/40 text-zinc-500 opacity-60',
          badge: 'bg-zinc-800/40 text-zinc-400 border-zinc-700/30',
          pulse: '',
          icon: 'text-zinc-600'
        };
    }
  };

  const steps = [
    {
      id: 'reader',
      name: 'Agent 1: The Reader',
      role: 'Structured Invoice Extractor',
      icon: BookOpen,
      desc: 'Parses raw text & checks document math integrity'
    },
    {
      id: 'auditor',
      name: 'Agent 2: The Auditor',
      role: 'Policy & Budget Enforcement',
      icon: ShieldCheck,
      desc: 'Cross-checks limits and restricted vendor guidelines'
    },
    {
      id: 'communicator',
      name: 'Agent 3: The Communicator',
      role: 'Auto Response Generator',
      icon: Mail,
      desc: 'Drafts tailored email response based on audit result'
    }
  ] as const;

  return (
    <div className="glass-panel p-6 flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            Multi-Agent Pipeline Graph
          </h3>
          <p className="text-xs text-zinc-400">
            Real-time pipeline orchestration visualizer
          </p>
        </div>
        <div className="flex gap-4 text-xs font-semibold">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-zinc-800 border border-zinc-600"></span> Idle</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse"></span> Running</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span> HITL Pause</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Done</span>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-stretch justify-between gap-4 relative">
        {steps.map((step, idx) => {
          const status = getStepStatus(step.id);
          const ui = getStatusClasses(status);
          const Icon = step.icon;

          return (
            <React.Fragment key={step.id}>
              {/* Agent Node Card */}
              <div className={`flex-1 border rounded-xl p-5 flex flex-col justify-between transition-all duration-300 relative ${ui.card}`}>
                {/* Visual Connector Lines for Medium/Large Screens */}
                {idx < steps.length - 1 && (
                  <div className="hidden md:flex absolute top-1/2 -right-6 transform -translate-y-1/2 z-10 text-zinc-700">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                )}

                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div className={`p-2.5 rounded-lg bg-zinc-950/40 border border-white/5 ${ui.icon}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex items-center gap-2">
                      {status === 'active' && <span className="pulse-indicator pulse-indigo"></span>}
                      {status === 'paused' && <span className="pulse-indicator pulse-amber"></span>}
                      {status === 'completed' && <span className="pulse-indicator pulse-green"></span>}
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${ui.badge}`}>
                        {status === 'idle' ? 'idle' : status === 'active' ? 'running' : status === 'paused' ? 'review' : 'completed'}
                      </span>
                    </div>
                  </div>
                  
                  <h4 className="font-bold text-white text-base leading-tight mb-1">{step.name}</h4>
                  <span className="text-indigo-400 font-mono text-[10px] uppercase tracking-wide font-semibold block mb-2">{step.role}</span>
                  <p className="text-xs text-zinc-400 font-normal">{step.desc}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                  <span className="text-[10px] text-zinc-500 font-medium">Stage {idx + 1} of 3</span>
                  {status === 'paused' && (
                    <span className="text-amber-400 text-[10px] flex items-center gap-1 font-bold animate-pulse">
                      <UserCheck className="w-3.5 h-3.5" /> Awaiting Review
                    </span>
                  )}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
