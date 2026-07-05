export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface InvoiceData {
  vendorName: string;
  invoiceDate: string;
  invoiceNumber: string;
  lineItems: LineItem[];
  totalAmount: number;
  department: string;
}

export interface AuditResult {
  approved: boolean;
  department: string;
  remainingBudget: number;
  requiredBudget: number;
  isOverBudget: boolean;
  vendorRestricted: boolean;
  vendorName: string;
  mathCheckPassed: boolean;
  mathDiscrepancyAmount: number;
  reasons: string[];
}

export interface CommunicationResult {
  recipient: string;
  subject: string;
  body: string;
  draftedAt: string;
  status: 'draft' | 'sent';
}

export interface LogEntry {
  id: string;
  timestamp: string;
  agentName: 'The Reader' | 'The Auditor' | 'The Communicator' | 'System';
  type: 'info' | 'success' | 'warning' | 'error' | 'validation' | 'step';
  message: string;
  details?: string;
}

export interface Budget {
  department: string;
  totalLimit: number;
  spent: number;
  currency: string;
}

export interface WorkflowState {
  currentStep: 'input' | 'reader_active' | 'reader_paused' | 'auditor_active' | 'auditor_paused' | 'communicator_active' | 'completed';
  rawInvoiceText: string;
  extractedInvoice: InvoiceData | null;
  auditResult: AuditResult | null;
  emailDraft: CommunicationResult | null;
  logs: LogEntry[];
  isLiveMode: boolean;
  geminiApiKey: string;
}

