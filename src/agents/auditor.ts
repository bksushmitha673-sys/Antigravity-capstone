import { GoogleGenAI, Type } from '@google/genai';
import { InvoiceData, AuditResult, LogEntry } from '../types';
import { mockBudgets, restrictedVendors } from '../data/mockBudget';

// Deterministic cross-checking & boundary rules
export function auditInvoiceRules(invoice: InvoiceData): AuditResult {
  const departmentName = invoice.department.toUpperCase();
  const matchedBudget = mockBudgets.find(b => b.department === departmentName);
  
  const reasons: string[] = [];
  let isOverBudget = false;
  let remainingBudget = 0;
  let requiredBudget = invoice.totalAmount;

  if (!matchedBudget) {
    reasons.push(`Unknown department code "${invoice.department}". Operations blocked.`);
    isOverBudget = true;
  } else {
    remainingBudget = matchedBudget.totalLimit - matchedBudget.spent;
    if (invoice.totalAmount > remainingBudget) {
      isOverBudget = true;
      reasons.push(`Budget Overrun: Department "${departmentName}" has only $${remainingBudget.toFixed(2)} remaining, but the invoice totals $${invoice.totalAmount.toFixed(2)} (exceeds limit by $${(invoice.totalAmount - remainingBudget).toFixed(2)}).`);
    }
  }

  // Check vendor restrictions
  const vendorNameLower = invoice.vendorName.toLowerCase();
  const restriction = restrictedVendors.find(v => vendorNameLower.includes(v.name.toLowerCase()) || v.name.toLowerCase().includes(vendorNameLower));
  
  let vendorRestricted = false;
  if (restriction) {
    vendorRestricted = true;
    reasons.push(`Vendor Security Policy Alert: "${invoice.vendorName}" is on the company restricted vendors list. Reason: "${restriction.reason}"`);
  }

  // Recalculate subtotal for safety
  const itemTotalSum = invoice.lineItems.reduce((acc, item) => acc + item.total, 0);
  const mathCheckPassed = Math.abs(itemTotalSum - invoice.totalAmount) <= 0.01;
  const mathDiscrepancyAmount = Math.abs(itemTotalSum - invoice.totalAmount);
  
  if (!mathCheckPassed) {
    reasons.push(`Mathematical Inconsistency: Sum of item totals ($${itemTotalSum.toFixed(2)}) does not match the invoice header total ($${invoice.totalAmount.toFixed(2)}).`);
  }

  const approved = !isOverBudget && !vendorRestricted && mathCheckPassed;

  if (approved) {
    reasons.push("Invoice satisfies all deterministic budget limits and vendor compliance rules.");
  }

  return {
    approved,
    department: departmentName,
    remainingBudget,
    requiredBudget,
    isOverBudget,
    vendorRestricted,
    vendorName: invoice.vendorName,
    mathCheckPassed,
    mathDiscrepancyAmount,
    reasons
  };
}

// Live Gemini call for policy analysis and reasoning
export async function runAuditorLive(apiKey: string, invoice: InvoiceData): Promise<{ data: AuditResult; logs: LogEntry[] }> {
  const logs: LogEntry[] = [];
  const addLog = (type: LogEntry['type'], msg: string, details?: string) => {
    logs.push({
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      agentName: 'The Auditor',
      type,
      message: msg,
      details
    });
  };

  addLog('step', 'Executing Auditor Agent. Querying company rules and budget sheets.');

  // Run deterministic audit checks first
  const auditResult = auditInvoiceRules(invoice);
  
  try {
    const ai = new GoogleGenAI({ apiKey });
    
    // Pass information to Gemini to request reasoning summary and risk analysis
    const prompt = `You are a corporate auditor. We have executed deterministic budget and restriction checks on an invoice. Integrate these findings with standard compliance standards to write a professional audit assessment report.
    
Invoice Details:
- Vendor: ${invoice.vendorName}
- Total: $${invoice.totalAmount}
- Department: ${invoice.department}
- Date: ${invoice.invoiceDate}

Deterministic Audit Logs:
${auditResult.reasons.map(r => `* [RULE]: ${r}`).join('\n')}

Please review these facts and write a compliance risk assessment. Keep it brief. Output a JSON format matching the schema.`;

    addLog('info', 'Consulting Gemini API for compliance risk assessment and reasoning.');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskAssessment: { type: Type.STRING, description: 'Short professional overview of the risk factors' },
            complianceNotes: { type: Type.STRING, description: 'Compliance audit comments' }
          },
          required: ['riskAssessment', 'complianceNotes']
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("Empty response from AI Auditor.");

    const parsedJson = JSON.parse(jsonText);
    
    // Add Gemini reasoning notes to reasons array
    const detailedReasons = [
      ...auditResult.reasons,
      `[AI Audit Risk]: ${parsedJson.riskAssessment}`,
      `[AI Audit Compliance]: ${parsedJson.complianceNotes}`
    ];

    addLog(auditResult.approved ? 'success' : 'warning', 
      auditResult.approved ? 'Deterministic and AI policy check passed. Invoice pre-approved.' : 'Auditor flagged violations in budget or vendor lists.',
      detailedReasons.join('\n')
    );

    return {
      data: {
        ...auditResult,
        reasons: detailedReasons
      },
      logs
    };
  } catch (error: any) {
    addLog('error', `AI Reasoning lookup failed: ${error.message}. Defaulting to deterministic rule check outputs.`);
    addLog(auditResult.approved ? 'success' : 'warning', 'Deterministic check complete.', auditResult.reasons.join('\n'));
    return { data: auditResult, logs };
  }
}

// Mock simulation of Auditor Agent
export function runAuditorMock(invoice: InvoiceData): { data: AuditResult; logs: LogEntry[] } {
  const logs: LogEntry[] = [];
  const addLog = (type: LogEntry['type'], msg: string, details?: string) => {
    logs.push({
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      agentName: 'The Auditor',
      type,
      message: msg,
      details
    });
  };

  addLog('step', 'Executing Auditor Agent. Consulting budget sheets and restricted vendor lists.');

  // Run deterministic check
  const auditResult = auditInvoiceRules(invoice);

  // Generate appropriate simulated reasoning logs based on findings
  let aiRisk = '';
  let aiNotes = '';

  if (auditResult.approved) {
    aiRisk = 'LOW risk. The invoice is standard, math is correct, and department has sufficient funds.';
    aiNotes = 'Vendor contract is active and matching standard Net 30 terms. Recommended for direct approval.';
  } else {
    if (auditResult.isOverBudget) {
      aiRisk = 'HIGH financial risk. Department budget cap would be violated if paid.';
      aiNotes = 'Procurement requires a revised invoice, department budget reallocation, or management override.';
    } else if (auditResult.vendorRestricted) {
      aiRisk = 'CRITICAL compliance risk. Restricted vendor engagement detected.';
      aiNotes = 'Corporate policy prohibits transactions with this entity without Legal/CTO signed override.';
    } else if (!auditResult.mathCheckPassed) {
      aiRisk = 'MEDIUM operational risk. Discrepancy between totals and items.';
      aiNotes = 'Request billing clarification or correction from the vendor to prevent overpayment.';
    } else {
      aiRisk = 'MEDIUM compliance risk. Operational issues found.';
      aiNotes = 'Hold processing until issues are corrected.';
    }
  }

  const detailedReasons = [
    ...auditResult.reasons,
    `[Simulated AI Risk]: ${aiRisk}`,
    `[Simulated AI Compliance]: ${aiNotes}`
  ];

  addLog(auditResult.approved ? 'success' : 'warning',
    auditResult.approved ? 'Auditor approved the transaction.' : 'Auditor flagged violations in budget or compliance policies.',
    detailedReasons.join('\n')
  );

  return {
    data: {
      ...auditResult,
      reasons: detailedReasons
    },
    logs
  };
}
