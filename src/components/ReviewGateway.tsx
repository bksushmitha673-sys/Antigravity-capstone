import React, { useState, useEffect } from 'react';
import { UserCheck, ShieldAlert, ShieldCheck, Check, X, AlertTriangle, Plus, Trash } from 'lucide-react';
import { InvoiceData, AuditResult, WorkflowState, LineItem } from '../types';

interface ReviewGatewayProps {
  state: WorkflowState;
  onApproveReader: (updatedInvoice: InvoiceData) => void;
  onRejectReader: () => void;
  onApproveAuditor: (updatedAudit: AuditResult) => void;
  onRejectAuditor: () => void;
}

export const ReviewGateway: React.FC<ReviewGatewayProps> = ({
  state,
  onApproveReader,
  onRejectReader,
  onApproveAuditor,
  onRejectAuditor
}) => {
  const { currentStep, extractedInvoice, auditResult } = state;

  // Reader Review Form State
  const [vendorName, setVendorName] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [department, setDepartment] = useState('');
  const [totalAmount, setTotalAmount] = useState(0);
  const [lineItems, setLineItems] = useState<LineItem[]>([]);

  // Math Validation states
  const [mathSubtotal, setMathSubtotal] = useState(0);
  const [mathError, setMathError] = useState('');

  // Auditor Review Form State
  const [auditApproved, setAuditApproved] = useState(false);
  const [auditReasons, setAuditReasons] = useState<string[]>([]);
  const [newReasonText, setNewReasonText] = useState('');

  // Sync state with incoming props on pause transitions
  useEffect(() => {
    if (currentStep === 'reader_paused' && extractedInvoice) {
      setVendorName(extractedInvoice.vendorName);
      setInvoiceNumber(extractedInvoice.invoiceNumber);
      setInvoiceDate(extractedInvoice.invoiceDate);
      setDepartment(extractedInvoice.department);
      setTotalAmount(extractedInvoice.totalAmount);
      setLineItems(extractedInvoice.lineItems);
    }
  }, [currentStep, extractedInvoice]);

  useEffect(() => {
    if (currentStep === 'auditor_paused' && auditResult) {
      setAuditApproved(auditResult.approved);
      setAuditReasons(auditResult.reasons);
    }
  }, [currentStep, auditResult]);

  // Dynamic Math recalculation
  useEffect(() => {
    if (currentStep === 'reader_paused') {
      const subtotal = lineItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
      setMathSubtotal(subtotal);
      
      const diff = Math.abs(subtotal - totalAmount);
      if (diff > 0.01) {
        setMathError(`Discrepancy: Line items subtotal is $${subtotal.toFixed(2)}, but invoice total is $${totalAmount.toFixed(2)} (diff: $${diff.toFixed(2)}).`);
      } else {
        setMathError('');
      }
    }
  }, [lineItems, totalAmount, currentStep]);

  // Line Item handlers
  const handleItemChange = (index: number, field: keyof LineItem, value: any) => {
    const updated = [...lineItems];
    const item = { ...updated[index] };
    
    if (field === 'quantity') {
      item.quantity = Number(value) || 0;
      item.total = item.quantity * item.unitPrice;
    } else if (field === 'unitPrice') {
      item.unitPrice = Number(value) || 0;
      item.total = item.quantity * item.unitPrice;
    } else if (field === 'description') {
      item.description = String(value);
    }
    
    updated[index] = item;
    setLineItems(updated);
  };

  const handleAddItem = () => {
    setLineItems([
      ...lineItems,
      {
        id: `item-${Date.now()}`,
        description: 'New Line Item',
        quantity: 1,
        unitPrice: 0.00,
        total: 0.00
      }
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setLineItems(lineItems.filter((_, idx) => idx !== index));
  };

  if (currentStep !== 'reader_paused' && currentStep !== 'auditor_paused') {
    return null;
  }

  return (
    <div className="glass-panel p-6 border-amber-500/30 bg-amber-950/5 relative overflow-hidden">
      {/* Background Amber Glow */}
      <div className="absolute -top-24 -right-24 w-48 h-48 rounded-full bg-amber-500/5 blur-3xl pointer-events-none"></div>
      
      <div className="flex items-center gap-3 border-b border-white/5 pb-4 mb-5">
        <div className="p-2.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse">
          <UserCheck className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider font-mono">
            Security preset boundary hold
          </span>
          <h2 className="text-xl font-bold text-white leading-tight">
            Human-In-The-Loop Review Gateway
          </h2>
        </div>
      </div>

      {/* STAGE 1 PAUSE: READER EXTRACED REVIEW */}
      {currentStep === 'reader_paused' && extractedInvoice && (
        <div className="flex flex-col gap-5">
          <div className="bg-amber-950/20 border border-amber-500/20 rounded-lg p-4 text-xs text-amber-200 leading-relaxed flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong>Verify Extracted Invoice Data:</strong> Agent 1 (The Reader) has completed extraction. Please verify and correct the fields below before releasing the data to Agent 2 (The Auditor) for policy checking.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Vendor Name</label>
              <input 
                type="text" 
                value={vendorName} 
                onChange={e => setVendorName(e.target.value)} 
                className="form-input" 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Invoice Number</label>
              <input 
                type="text" 
                value={invoiceNumber} 
                onChange={e => setInvoiceNumber(e.target.value)} 
                className="form-input" 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Invoice Date</label>
              <input 
                type="text" 
                value={invoiceDate} 
                onChange={e => setInvoiceDate(e.target.value)} 
                className="form-input" 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Target Department</label>
              <select 
                value={department} 
                onChange={e => setDepartment(e.target.value)} 
                className="form-input bg-zinc-900"
              >
                <option value="IT">IT</option>
                <option value="MARKETING">MARKETING</option>
                <option value="OPERATIONS">OPERATIONS</option>
              </select>
            </div>
          </div>

          {/* Line Items Editor */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="form-label">Line Items Listing</label>
              <button 
                onClick={handleAddItem}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1.5 px-2.5 py-1 rounded bg-indigo-950/40 border border-indigo-900/40"
              >
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>

            <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
              {lineItems.map((item, idx) => (
                <div key={item.id} className="flex gap-2.5 items-center bg-zinc-950/40 p-2.5 rounded-lg border border-white/5">
                  <div className="flex-1">
                    <input 
                      type="text" 
                      value={item.description} 
                      onChange={e => handleItemChange(idx, 'description', e.target.value)}
                      placeholder="Description" 
                      className="form-input w-full text-xs" 
                    />
                  </div>
                  <div className="w-16">
                    <input 
                      type="number" 
                      value={item.quantity} 
                      onChange={e => handleItemChange(idx, 'quantity', e.target.value)}
                      placeholder="Qty" 
                      className="form-input w-full text-xs text-center" 
                    />
                  </div>
                  <div className="w-24">
                    <input 
                      type="number" 
                      step="0.01" 
                      value={item.unitPrice} 
                      onChange={e => handleItemChange(idx, 'unitPrice', e.target.value)}
                      placeholder="Price" 
                      className="form-input w-full text-xs text-right" 
                    />
                  </div>
                  <div className="w-24 text-right pr-2 text-xs font-mono text-zinc-300">
                    ${(item.quantity * item.unitPrice).toFixed(2)}
                  </div>
                  <button 
                    onClick={() => handleRemoveItem(idx)}
                    className="text-zinc-500 hover:text-rose-400 p-1"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Math Check Warnings */}
          <div className="flex flex-col gap-3 pt-3 border-t border-white/5">
            <div className="flex justify-between items-center text-xs font-semibold">
              <span className="text-zinc-400">Total Amount Header:</span>
              <div className="flex items-center gap-2">
                <span className="text-zinc-500">$</span>
                <input 
                  type="number" 
                  step="0.01" 
                  value={totalAmount} 
                  onChange={e => setTotalAmount(parseFloat(e.target.value) || 0)} 
                  className="form-input text-right w-28 text-xs font-mono" 
                />
              </div>
            </div>

            {mathError ? (
              <div className="bg-rose-950/20 border border-rose-500/20 text-rose-300 p-3 rounded-lg text-xs font-medium flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>{mathError}</span>
              </div>
            ) : (
              <div className="bg-emerald-950/20 border border-emerald-500/20 text-emerald-300 p-3 rounded-lg text-xs font-medium flex items-center gap-2.5">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Deterministic math matches: Item subtotal (${mathSubtotal.toFixed(2)}) is equal to invoice total.</span>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 justify-end mt-4 pt-4 border-t border-white/5">
            <button 
              onClick={onRejectReader}
              className="btn btn-secondary border-rose-900/30 text-rose-300 hover:bg-rose-950/20"
            >
              <X className="w-4 h-4" /> Reject & Abort
            </button>
            <button 
              onClick={() => onApproveReader({
                vendorName,
                invoiceNumber,
                invoiceDate,
                department,
                totalAmount,
                lineItems
              })}
              className="btn btn-primary"
            >
              <Check className="w-4 h-4" /> Approve Data & Audit
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2 PAUSE: AUDITOR ACTION OVERRIDE */}
      {currentStep === 'auditor_paused' && auditResult && (
        <div className="flex flex-col gap-5">
          <div className={`border rounded-lg p-4 flex gap-3 ${
            auditApproved 
              ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-200' 
              : 'bg-rose-950/20 border-rose-500/20 text-rose-200'
          }`}>
            <div className="mt-0.5">
              {auditApproved ? <ShieldCheck className="w-5 h-5 text-emerald-400" /> : <ShieldAlert className="w-5 h-5 text-rose-400" />}
            </div>
            <div className="text-xs">
              <h4 className="font-bold text-sm text-white mb-1">
                Auditor Audit Verdict: {auditApproved ? 'APPROVED' : 'FLAGGED / VIOLATION'}
              </h4>
              <p>
                Agent 2 (The Auditor) evaluated the invoice. You have the right to manually override the audit findings before generating communication response drafts.
              </p>
            </div>
          </div>

          {/* Reasons List */}
          <div>
            <label className="form-label mb-2 block">Audit Assessment Points</label>
            <div className="flex flex-col gap-1.5 mb-3">
              {auditReasons.map((reason, idx) => (
                <div key={idx} className="flex justify-between items-start gap-2.5 bg-zinc-950/40 p-2.5 rounded border border-white/5 text-xs text-zinc-300 font-mono">
                  <span>{reason}</span>
                  <button 
                    onClick={() => setAuditReasons(auditReasons.filter((_, i) => i !== idx))}
                    className="text-zinc-500 hover:text-rose-400 p-0.5 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input 
                type="text" 
                value={newReasonText}
                onChange={e => setNewReasonText(e.target.value)}
                placeholder="Add manual compliance note or override justification..."
                className="form-input flex-1 text-xs" 
              />
              <button 
                onClick={() => {
                  if (newReasonText.trim()) {
                    setAuditReasons([...auditReasons, `[Manual Note]: ${newReasonText.trim()}`]);
                    setNewReasonText('');
                  }
                }}
                className="btn btn-secondary text-xs"
              >
                Add Note
              </button>
            </div>
          </div>

          {/* Decision Overrides */}
          <div className="flex items-center gap-4 bg-zinc-950/40 p-3.5 rounded-lg border border-white/5">
            <span className="text-xs font-bold text-zinc-400">Manual Decision Override:</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAuditApproved(true)}
                className={`btn text-xs py-1 px-3 ${
                  auditApproved 
                    ? 'bg-emerald-600 text-white font-semibold' 
                    : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                }`}
              >
                Force Approved
              </button>
              <button
                type="button"
                onClick={() => setAuditApproved(false)}
                className={`btn text-xs py-1 px-3 ${
                  !auditApproved 
                    ? 'bg-rose-600 text-white font-semibold' 
                    : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                }`}
              >
                Force Flagged
              </button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 justify-end mt-4 pt-4 border-t border-white/5">
            <button 
              onClick={onRejectAuditor}
              className="btn btn-secondary border-rose-900/30 text-rose-300 hover:bg-rose-950/20"
            >
              <X className="w-4 h-4" /> Reject & Abort
            </button>
            <button 
              onClick={() => onApproveAuditor({
                ...auditResult,
                approved: auditApproved,
                reasons: auditReasons
              })}
              className="btn btn-primary"
            >
              <Check className="w-4 h-4" /> Finalize Handoff & Draft Email
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
