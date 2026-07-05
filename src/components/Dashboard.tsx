import React, { useState } from 'react';
import { Play, RotateCcw, Shield, Sparkles, Key, FileText, Send, CheckCircle } from 'lucide-react';
import { WorkflowState, InvoiceData, AuditResult, LogEntry } from '../types';
import { sampleInvoices } from '../data/sampleInvoices';
import { mockBudgets } from '../data/mockBudget';
import { AgentNode } from './AgentNode';
import { ReviewGateway } from './ReviewGateway';
import { AuditTrailView } from './AuditTrailView';
import { runReaderMock, runReaderLive } from '../agents/reader';
import { runAuditorMock, runAuditorLive } from '../agents/auditor';
import { runCommunicatorMock, runCommunicatorLive } from '../agents/communicator';

export const Dashboard: React.FC = () => {
  // Global workflow state
  const [state, setState] = useState<WorkflowState>({
    currentStep: 'input',
    rawInvoiceText: sampleInvoices[0].rawText,
    extractedInvoice: null,
    auditResult: null,
    emailDraft: null,
    logs: [
      {
        id: 'system-init',
        timestamp: new Date().toISOString(),
        agentName: 'System',
        type: 'info',
        message: 'Multi-Agent Smart Procurement System loaded. Select an invoice scenario to begin.'
      }
    ],
    isLiveMode: false,
    geminiApiKey: localStorage.getItem('GEMINI_API_KEY') || ''
  });

  const [selectedInvoiceId, setSelectedInvoiceId] = useState(sampleInvoices[0].id);
  const [emailStatus, setEmailStatus] = useState<'idle' | 'sending' | 'sent'>('idle');

  // Add a log entry helper
  const appendLogs = (newLogs: LogEntry[]) => {
    setState(prev => ({
      ...prev,
      logs: [...prev.logs, ...newLogs]
    }));
  };

  const appendSystemLog = (type: LogEntry['type'], message: string, details?: string) => {
    setState(prev => ({
      ...prev,
      logs: [
        ...prev.logs,
        {
          id: Math.random().toString(36).substr(2, 9),
          timestamp: new Date().toISOString(),
          agentName: 'System',
          type,
          message,
          details
        }
      ]
    }));
  };

  // Load sample invoices
  const handleSelectInvoice = (id: string) => {
    const matched = sampleInvoices.find(inv => inv.id === id);
    if (matched) {
      setSelectedInvoiceId(id);
      setState(prev => ({
        ...prev,
        rawInvoiceText: matched.rawText
      }));
      appendSystemLog('info', `Loaded invoice scenario: "${matched.name}"`);
    }
  };

  // Toggle Live Mode
  const handleToggleLiveMode = (live: boolean) => {
    setState(prev => ({ ...prev, isLiveMode: live }));
    appendSystemLog('info', `Switched execution engine to: ${live ? 'LIVE GEMINI API' : 'SIMULATION MODE (MOCK)'}`);
  };

  // Save API Key
  const handleSaveApiKey = (key: string) => {
    localStorage.setItem('GEMINI_API_KEY', key);
    setState(prev => ({ ...prev, geminiApiKey: key }));
    appendSystemLog('success', 'Gemini API Key cached in local browser storage.');
  };

  // Execute Agent 1: The Reader
  const triggerReaderAgent = async () => {
    if (!state.rawInvoiceText.trim()) {
      appendSystemLog('error', 'Invoice content is empty. Cannot start pipeline.');
      return;
    }

    setState(prev => ({
      ...prev,
      currentStep: 'reader_active',
      extractedInvoice: null,
      auditResult: null,
      emailDraft: null
    }));

    appendSystemLog('info', 'Executing Agent 1: The Reader (Data Extraction).');

    // Artificial delay for visual feedback
    await new Promise(r => setTimeout(r, 1200));

    if (state.isLiveMode) {
      if (!state.geminiApiKey) {
        appendSystemLog('error', 'Gemini API key is missing. Add your key or switch to Simulation Mode.');
        setState(prev => ({ ...prev, currentStep: 'input' }));
        return;
      }
      
      const { data, logs } = await runReaderLive(state.geminiApiKey, state.rawInvoiceText);
      appendLogs(logs);
      
      if (data) {
        setState(prev => ({
          ...prev,
          extractedInvoice: data,
          currentStep: 'reader_paused'
        }));
        appendSystemLog('warning', 'Boundary Check Active: Pause pipeline. Prompting human approval for extracted data.');
      } else {
        setState(prev => ({ ...prev, currentStep: 'input' }));
        appendSystemLog('error', 'Reader Agent failed to extract structured JSON. Resetting pipeline.');
      }
    } else {
      const { data, logs } = runReaderMock(state.rawInvoiceText);
      appendLogs(logs);
      
      setState(prev => ({
        ...prev,
        extractedInvoice: data,
        currentStep: 'reader_paused'
      }));
      appendSystemLog('warning', 'Boundary Check Active: Pause pipeline. Awaiting human approval for extracted data.');
    }
  };

  // Human releases Reader boundary hold
  const handleApproveReader = async (approvedInvoice: InvoiceData) => {
    setState(prev => ({
      ...prev,
      extractedInvoice: approvedInvoice,
      currentStep: 'auditor_active'
    }));

    appendSystemLog('success', 'Handoff approved by user. Boundary lock released.');
    appendSystemLog('info', 'Executing Agent 2: The Auditor (Compliance & Budget Check).');

    await new Promise(r => setTimeout(r, 1200));

    if (state.isLiveMode) {
      const { data, logs } = await runAuditorLive(state.geminiApiKey, approvedInvoice);
      appendLogs(logs);
      setState(prev => ({
        ...prev,
        auditResult: data,
        currentStep: 'auditor_paused'
      }));
      appendSystemLog('warning', 'Boundary Check Active: Pause pipeline. Prompting human approval for audit results.');
    } else {
      const { data, logs } = runAuditorMock(approvedInvoice);
      appendLogs(logs);
      setState(prev => ({
        ...prev,
        auditResult: data,
        currentStep: 'auditor_paused'
      }));
      appendSystemLog('warning', 'Boundary Check Active: Pause pipeline. Awaiting human approval for audit results.');
    }
  };

  const handleRejectReader = () => {
    setState(prev => ({ ...prev, currentStep: 'input' }));
    appendSystemLog('error', 'Pipeline processing aborted by human review at Reader stage.');
  };

  // Human releases Auditor boundary hold
  const handleApproveAuditor = async (approvedAudit: AuditResult) => {
    if (!state.extractedInvoice) return;

    setState(prev => ({
      ...prev,
      auditResult: approvedAudit,
      currentStep: 'communicator_active'
    }));

    appendSystemLog('success', 'Handoff approved by user. Release Auditor boundary lock.');
    appendSystemLog('info', 'Executing Agent 3: The Communicator (Auto Email Drafter).');

    await new Promise(r => setTimeout(r, 1200));

    if (state.isLiveMode) {
      const { data, logs } = await runCommunicatorLive(state.geminiApiKey, state.extractedInvoice, approvedAudit);
      appendLogs(logs);
      setState(prev => ({
        ...prev,
        emailDraft: data,
        currentStep: 'completed'
      }));
      appendSystemLog('success', 'Communicator generated corporate response email draft. Processing complete.');
    } else {
      const { data, logs } = runCommunicatorMock(state.extractedInvoice, approvedAudit);
      appendLogs(logs);
      setState(prev => ({
        ...prev,
        emailDraft: data,
        currentStep: 'completed'
      }));
      appendSystemLog('success', 'Communicator generated corporate response email draft (Simulated).');
    }
    setEmailStatus('idle');
  };

  const handleRejectAuditor = () => {
    setState(prev => ({ ...prev, currentStep: 'input' }));
    appendSystemLog('error', 'Pipeline processing aborted by human review at Auditor stage.');
  };

  // Clear System Logs
  const handleClearLogs = () => {
    setState(prev => ({
      ...prev,
      logs: [
        {
          id: 'system-clear',
          timestamp: new Date().toISOString(),
          agentName: 'System',
          type: 'info',
          message: 'Audit logs cleared.'
        }
      ]
    }));
  };

  // Reset System State
  const handleResetPipeline = () => {
    setState(prev => ({
      ...prev,
      currentStep: 'input',
      extractedInvoice: null,
      auditResult: null,
      emailDraft: null
    }));
    setEmailStatus('idle');
    appendSystemLog('info', 'System reset. Awaiting new raw invoice inputs.');
  };

  // Handle Send Email click
  const handleSendEmail = () => {
    setEmailStatus('sending');
    appendSystemLog('info', `Sending finalized email notification to ${state.emailDraft?.recipient}...`);
    
    setTimeout(() => {
      setEmailStatus('sent');
      setState(prev => prev.emailDraft ? {
        ...prev,
        emailDraft: { ...prev.emailDraft, status: 'sent' }
      } : prev);
      appendSystemLog('success', `Email successfully sent and cataloged under invoice log.`);
    }, 1500);
  };

  // Budget summaries for display
  const getRemainingBudget = (b: typeof mockBudgets[0]) => b.totalLimit - b.spent;

  return (
    <div className="app-container">
      {/* Title Header banner */}
      <div className="glass-panel header">
        <div className="header-title">
          <h1>Multi-Agent Smart Procurement & Invoice Auditing System</h1>
          <div className="header-subtitle">
            Course Compliance 7-Pillar Secure Agent Pipeline
          </div>
        </div>
        
        {/* Live/Mock Selector & API config */}
        <div className="flex items-center gap-3">
          <div className="bg-zinc-950/80 rounded-lg p-1.5 border border-white/5 flex gap-1.5 text-xs font-semibold">
            <button
              onClick={() => handleToggleLiveMode(false)}
              className={`py-1.5 px-3 rounded transition-all ${
                !state.isLiveMode 
                  ? 'bg-zinc-800 text-indigo-400 font-bold shadow' 
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Simulation Mode
            </button>
            <button
              onClick={() => handleToggleLiveMode(true)}
              className={`py-1.5 px-3 rounded transition-all flex items-center gap-1 ${
                state.isLiveMode 
                  ? 'bg-indigo-600 text-white font-bold shadow' 
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Live Gemini
            </button>
          </div>
        </div>
      </div>

      {/* API Key Modal Panel (if Live Mode) */}
      {state.isLiveMode && (
        <div className="glass-panel p-4 border-indigo-500/20 bg-indigo-950/5 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400 border border-indigo-500/20">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Gemini API Connection</div>
              <div className="text-[10px] text-zinc-400">Your key stays locally in your browser storage. Uses gemini-2.5-flash.</div>
            </div>
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <input
              type="password"
              placeholder="Paste GEMINI_API_KEY here..."
              value={state.geminiApiKey}
              onChange={e => handleSaveApiKey(e.target.value)}
              className="form-input text-xs w-full md:w-80"
            />
          </div>
        </div>
      )}

      {/* Main Orchestration Node Diagram */}
      <AgentNode state={state} />

      {/* Core Split Screen layout */}
      <div className="main-grid">
        {/* Main Work Area (Left) */}
        <div className="workflow-section">
          {/* STEP 1: INPUT ZONE */}
          {state.currentStep === 'input' && (
            <div className="glass-panel p-6 flex flex-col gap-5">
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-400" />
                  1. Raw Invoice Processing Intake
                </h3>
              </div>

              {/* Sample Selector */}
              <div className="form-group">
                <label className="form-label">Choose Pre-configured Scenario</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {sampleInvoices.map(inv => (
                    <button
                      key={inv.id}
                      onClick={() => handleSelectInvoice(inv.id)}
                      className={`p-3 rounded-lg border text-left transition-all text-xs flex flex-col justify-between h-20 ${
                        selectedInvoiceId === inv.id
                          ? 'border-indigo-500 bg-indigo-950/20 text-white font-semibold'
                          : 'border-zinc-800 bg-zinc-900/30 text-zinc-400 hover:bg-zinc-800/40'
                      }`}
                    >
                      <span className="font-bold line-clamp-1">{inv.name.split(' - ')[0]}</span>
                      <span className="text-[10px] text-zinc-500 line-clamp-2 mt-1 leading-normal font-normal">
                        {inv.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Raw text input */}
              <div className="form-group">
                <label className="form-label">Invoice Text Data</label>
                <textarea
                  value={state.rawInvoiceText}
                  onChange={e => setState(prev => ({ ...prev, rawInvoiceText: e.target.value }))}
                  className="form-input font-mono text-xs h-60"
                  placeholder="Paste billing itemization details here..."
                ></textarea>
              </div>

              {/* Action trigger button */}
              <div className="flex justify-between items-center mt-2">
                <div className="text-[10px] text-zinc-500 flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" /> All operations require HITL verification.
                </div>
                <button
                  onClick={triggerReaderAgent}
                  className="btn btn-primary"
                >
                  <Play className="w-4 h-4 fill-white" /> Initiate Process Pipeline
                </button>
              </div>
            </div>
          )}

          {/* ACTIVE PIPELINE RUNNING PROGRESS BAR */}
          {(state.currentStep === 'reader_active' || state.currentStep === 'auditor_active' || state.currentStep === 'communicator_active') && (
            <div className="glass-panel p-10 flex flex-col items-center justify-center gap-5 text-center min-h-[350px]">
              <div className="relative flex items-center justify-center">
                <div className="w-16 h-16 rounded-full border-4 border-indigo-500/10 border-t-indigo-500 animate-spin"></div>
                <Sparkles className="w-6 h-6 text-indigo-400 absolute animate-pulse" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white mb-1">
                  {state.currentStep === 'reader_active' && 'Agent 1 is scanning invoice...'}
                  {state.currentStep === 'auditor_active' && 'Agent 2 is analyzing budgets...'}
                  {state.currentStep === 'communicator_active' && 'Agent 3 is drafting communications...'}
                </h3>
                <p className="text-xs text-zinc-400 font-mono">
                  {state.currentStep === 'reader_active' && 'Extracting line items and schema boundaries.'}
                  {state.currentStep === 'auditor_active' && 'Validating limits and vendor restriction rules.'}
                  {state.currentStep === 'communicator_active' && 'Configuring custom approval templates.'}
                </p>
              </div>
            </div>
          )}

          {/* REVIEW GATEWAYS */}
          <ReviewGateway
            state={state}
            onApproveReader={handleApproveReader}
            onRejectReader={handleRejectReader}
            onApproveAuditor={handleApproveAuditor}
            onRejectAuditor={handleRejectAuditor}
          />

          {/* FINAL EMAIL GENERATION RESULT SCREEN */}
          {state.currentStep === 'completed' && state.emailDraft && (
            <div className="glass-panel p-6 flex flex-col gap-5 border-emerald-500/30 bg-emerald-950/5 relative overflow-hidden">
              <div className="absolute -top-24 -right-24 w-48 h-48 rounded-full bg-emerald-500/5 blur-3xl pointer-events-none"></div>

              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-400" />
                  Workflow Execution Complete
                </h3>
                <button
                  onClick={handleResetPipeline}
                  className="btn btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Start New Invoice
                </button>
              </div>

              {/* Email client rendering */}
              <div className="border border-white/5 rounded-xl bg-zinc-950/80 overflow-hidden flex flex-col">
                <div className="bg-zinc-900/60 p-4 border-b border-white/5 text-xs flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-zinc-400">
                    <span className="w-12 font-semibold">To:</span>
                    <span className="text-indigo-300 font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                      {state.emailDraft.recipient}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-400">
                    <span className="w-12 font-semibold">Cc:</span>
                    <span className="text-zinc-500 font-mono">
                      {state.extractedInvoice?.department.toLowerCase()}-mgr@acme-corp.com
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-400">
                    <span className="w-12 font-semibold">Subject:</span>
                    <span className="text-zinc-200 font-semibold">{state.emailDraft.subject}</span>
                  </div>
                </div>

                {/* Email Body */}
                <div className="p-4">
                  <textarea
                    value={state.emailDraft.body}
                    onChange={e => setState(prev => prev.emailDraft ? {
                      ...prev,
                      emailDraft: { ...prev.emailDraft, body: e.target.value }
                    } : prev)}
                    className="form-input font-sans text-xs w-full h-80 bg-transparent border-none focus:outline-none focus:ring-0 p-0 leading-relaxed text-zinc-300 scrollbar-thin resize-none"
                  ></textarea>
                </div>

                {/* Email actions footer */}
                <div className="p-3 bg-zinc-900/40 border-t border-white/5 flex justify-between items-center text-xs">
                  <span className="text-zinc-500">
                    Drafted at: {new Date(state.emailDraft.draftedAt).toLocaleTimeString()}
                  </span>
                  
                  {state.emailDraft.status === 'sent' ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-950/20 border border-emerald-900/30">
                      <CheckCircle className="w-4 h-4" /> Message Sent
                    </span>
                  ) : (
                    <button
                      onClick={handleSendEmail}
                      disabled={emailStatus === 'sending'}
                      className="btn btn-primary py-1.5 px-4 text-xs"
                    >
                      <Send className="w-3.5 h-3.5" /> 
                      {emailStatus === 'sending' ? 'Sending...' : 'Approve & Send Email'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Info Columns / Logs Panel (Right) */}
        <div className="flex flex-col gap-6">
          {/* Mock Budgets Status Table */}
          <div className="glass-panel p-5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
              <Shield className="w-4 h-4 text-indigo-400" />
              Corporate Budget Limits
            </h3>
            
            <div className="flex flex-col gap-2.5">
              {mockBudgets.map(budget => {
                const remaining = getRemainingBudget(budget);
                const pct = (budget.spent / budget.totalLimit) * 100;
                
                return (
                  <div key={budget.department} className="bg-zinc-950/40 p-3 rounded-lg border border-white/5 text-xs flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white font-mono">{budget.department}</span>
                      <span className="text-zinc-400 font-semibold font-mono">
                        ${remaining.toLocaleString()} left
                      </span>
                    </div>
                    
                    {/* Progress slider bar */}
                    <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          pct >= 95 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-indigo-500'
                        }`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      ></div>
                    </div>

                    <div className="flex justify-between text-[10px] text-zinc-500">
                      <span>Spent: ${budget.spent.toLocaleString()}</span>
                      <span>Limit: ${budget.totalLimit.toLocaleString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Audit Logs Trail Viewport */}
          <AuditTrailView 
            logs={state.logs} 
            onClearLogs={handleClearLogs} 
          />
        </div>
      </div>
    </div>
  );
};
export default Dashboard;
