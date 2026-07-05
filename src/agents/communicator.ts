import { GoogleGenAI, Type } from '@google/genai';
import { InvoiceData, AuditResult, CommunicationResult, LogEntry } from '../types';
import { vendorContacts } from '../data/mockBudget';

// Get contact for vendor
function getVendorContact(vendorName: string) {
  const vendorLower = vendorName.toLowerCase();
  const match = Object.keys(vendorContacts).find(k => vendorLower.includes(k.toLowerCase()) || k.toLowerCase().includes(vendorLower));
  return match ? vendorContacts[match] : vendorContacts['Default'];
}

// Live email drafting with Gemini
export async function runCommunicatorLive(
  apiKey: string,
  invoice: InvoiceData,
  audit: AuditResult
): Promise<{ data: CommunicationResult; logs: LogEntry[] }> {
  const logs: LogEntry[] = [];
  const addLog = (type: LogEntry['type'], msg: string, details?: string) => {
    logs.push({
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      agentName: 'The Communicator',
      type,
      message: msg,
      details
    });
  };

  addLog('step', 'Executing Communicator Agent. Drafting vendor email response.');
  
  const contact = getVendorContact(invoice.vendorName);
  addLog('info', `Vendor contact resolved: ${contact.name} (${contact.email}).`);

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    const prompt = `You are a professional automated communications assistant for Acme Corp's Procurement department.
    Draft an email response to the vendor contact "${contact.name}" regarding their invoice "${invoice.invoiceNumber}".
    
    Invoice parameters:
    - Vendor Name: ${invoice.vendorName}
    - Total Amount: $${invoice.totalAmount}
    - Department: ${invoice.department}
    - Invoice Number: ${invoice.invoiceNumber}
    
    Audit Decision: ${audit.approved ? 'APPROVED' : 'FLAGGED / REJECTED'}
    Audit Explanations/Reasons:
    ${audit.reasons.map(r => `- ${r}`).join('\n')}
    
    Email requirements:
    1. Greeting: Address ${contact.name} politely.
    2. Tone: Professional, courteous, clear.
    3. If APPROVED: Thank them, confirm the invoice is being processed under standard Net 30 terms, and specify the approved amount.
    4. If FLAGGED/REJECTED: Politely explain the issues (be transparent about math discrepancies or budget checks), and describe what corrective actions are needed (e.g., submitting a corrected invoice or speaking with the department head). Do NOT sound accusatory.
    5. Signature: "Acme Corp Procurement Services".
    
    Output JSON according to the schema.`;

    addLog('info', 'Invoking Gemini API to draft a context-aware professional email.');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING, description: 'The email subject line' },
            body: { type: Type.STRING, description: 'The email body text (paragraphs separated by newlines)' }
          },
          required: ['subject', 'body']
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("Empty response from Gemini.");

    const parsedJson = JSON.parse(jsonText);

    addLog('success', 'Professional email draft successfully created by AI.', `Subject: ${parsedJson.subject}\n\n${parsedJson.body}`);

    return {
      data: {
        recipient: contact.email,
        subject: parsedJson.subject,
        body: parsedJson.body,
        draftedAt: new Date().toISOString(),
        status: 'draft'
      },
      logs
    };
  } catch (error: any) {
    addLog('error', `Failed to generate email via live API: ${error.message}. Executing fallback email draft templates.`);
    // Fallback to mock
    return runCommunicatorMock(invoice, audit);
  }
}

// Mock/Simulated email drafting
export function runCommunicatorMock(invoice: InvoiceData, audit: AuditResult): { data: CommunicationResult; logs: LogEntry[] } {
  const logs: LogEntry[] = [];
  const addLog = (type: LogEntry['type'], msg: string, details?: string) => {
    logs.push({
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      agentName: 'The Communicator',
      type,
      message: msg,
      details
    });
  };

  addLog('step', 'Executing Communicator Agent (Simulated). Drafting vendor email.');

  const contact = getVendorContact(invoice.vendorName);
  addLog('info', `Vendor contact resolved: ${contact.name} (${contact.email}).`);

  let subject = '';
  let body = '';

  if (audit.approved) {
    subject = `Approved: Acme Corp Invoice Processing (#${invoice.invoiceNumber})`;
    body = `Dear ${contact.name},

Thank you for submitting invoice #${invoice.invoiceNumber} in the amount of $${invoice.totalAmount.toFixed(2)} for the ${invoice.department} department.

We are pleased to inform you that the invoice has passed our automated compliance and budget auditing checks. It has been approved and queued for payment processing.

Payment will be issued in accordance with our standard Net 30 terms. If you have any questions or require updates regarding payment disbursement, please do not hesitate to reply to this email.

Best regards,

Acme Corp Procurement Services
accounts-payable@acme-corp.com`;
  } else {
    subject = `Attention Required: Acme Corp Invoice Verification (#${invoice.invoiceNumber})`;
    
    let issueDescription = '';
    if (!audit.mathCheckPassed) {
      issueDescription = `a mathematical discrepancy was detected between the sum of individual line items and the invoice total. The line items sum to a different amount than the stated total of $${invoice.totalAmount.toFixed(2)}.`;
    } else if (audit.isOverBudget) {
      issueDescription = `the invoice total exceeds the allocated budget limit for the ${invoice.department} department.`;
    } else if (audit.vendorRestricted) {
      issueDescription = `our security check flagged that "${invoice.vendorName}" requires executive review and compliance clearance before purchase orders can be settled.`;
    } else {
      issueDescription = `some corporate procurement policy compliance rules were not met.`;
    }

    body = `Dear ${contact.name},

We have received invoice #${invoice.invoiceNumber} in the amount of $${invoice.totalAmount.toFixed(2)} directed to our ${invoice.department} department.

During our mandatory automated audit checking process, the invoice was flagged for administrative review due to the following reason(s):

${audit.reasons.map(r => `* ${r}`).join('\n')}

Specifically, ${issueDescription}

As a result, we have placed a temporary administrative hold on this invoice. To resolve this:
- If a correction is needed, please send an updated, corrected invoice referencing invoice number #${invoice.invoiceNumber}.
- If you have supporting documentation or pre-approval logs, please reply directly with them attached.

We appreciate your cooperation in helping us resolve this compliance hold quickly.

Best regards,

Acme Corp Procurement Services
compliance-officer@acme-corp.com`;
  }

  addLog('success', 'Email draft finalized (Simulated). Ready for review.', `Subject: ${subject}\n\n${body}`);

  return {
    data: {
      recipient: contact.email,
      subject,
      body,
      draftedAt: new Date().toISOString(),
      status: 'draft'
    },
    logs
  };
}
