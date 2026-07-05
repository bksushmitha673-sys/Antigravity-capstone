import { GoogleGenAI, Type } from '@google/genai';
import { InvoiceData, LogEntry } from '../types';

// Deterministic Boundary & Validation Check
export function validateInvoiceSchema(data: any): { valid: boolean; errors: string[]; parsed: InvoiceData | null } {
  const errors: string[] = [];
  
  if (!data.vendorName || typeof data.vendorName !== 'string') {
    errors.push("Missing or invalid 'vendorName'.");
  }
  if (!data.invoiceNumber || typeof data.invoiceNumber !== 'string') {
    errors.push("Missing or invalid 'invoiceNumber'.");
  }
  if (!data.invoiceDate || typeof data.invoiceDate !== 'string') {
    errors.push("Missing or invalid 'invoiceDate'.");
  }
  if (!data.department || typeof data.department !== 'string') {
    errors.push("Missing or invalid 'department'.");
  }
  if (!data.totalAmount || typeof data.totalAmount !== 'number') {
    errors.push("Missing or invalid 'totalAmount'.");
  }
  if (!Array.isArray(data.lineItems)) {
    errors.push("Missing or invalid 'lineItems' list.");
  }

  if (errors.length > 0) {
    return { valid: false, errors, parsed: null };
  }

  // Ensure line items have correct types and calculate subtotal
  let calculatedSubtotal = 0;
  const cleanedItems = data.lineItems.map((item: any, index: number) => {
    const qty = Number(item.quantity) || 0;
    const price = Number(item.unitPrice) || 0;
    const lineTotal = Number(item.total) || (qty * price);
    calculatedSubtotal += lineTotal;

    return {
      id: item.id || `item-${index + 1}`,
      description: item.description || 'Unknown Item',
      quantity: qty,
      unitPrice: price,
      total: lineTotal
    };
  });

  const parsed: InvoiceData = {
    vendorName: data.vendorName.trim(),
    invoiceDate: data.invoiceDate.trim(),
    invoiceNumber: data.invoiceNumber.trim(),
    lineItems: cleanedItems,
    totalAmount: Number(data.totalAmount),
    department: data.department.trim().toUpperCase()
  };

  // Math checking (allow 0.01 tolerance for floating point rounding)
  const mathDiff = Math.abs(calculatedSubtotal - parsed.totalAmount);
  if (mathDiff > 0.01) {
    errors.push(`Mathematical Discrepancy: Sum of line items is $${calculatedSubtotal.toFixed(2)}, but invoice total states $${parsed.totalAmount.toFixed(2)}. Difference: $${mathDiff.toFixed(2)}.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    parsed
  };
}

// Live parsing using Gemini API
export async function runReaderLive(apiKey: string, rawText: string): Promise<{ data: InvoiceData | null; logs: LogEntry[]; rawResponse?: string }> {
  const logs: LogEntry[] = [];
  const addLog = (type: LogEntry['type'], msg: string, details?: string) => {
    logs.push({
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      agentName: 'The Reader',
      type,
      message: msg,
      details
    });
  };

  addLog('step', 'Starting live invoice text parsing via Gemini 2.5 Flash.');
  
  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are a high-accuracy procurement invoice reading agent. Parse the following invoice raw text into the requested structured JSON format. Return only JSON conforming to the schema.
    
Raw Invoice Text:
"""
${rawText}
"""`;

    addLog('info', 'Sending invoice text to Gemini API with structured response schema configuration.');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            vendorName: { type: Type.STRING, description: 'Name of the issuing company or vendor' },
            invoiceDate: { type: Type.STRING, description: 'Invoice date (e.g. YYYY-MM-DD)' },
            invoiceNumber: { type: Type.STRING, description: 'Invoice ID or invoice number' },
            department: { type: Type.STRING, description: 'Target department matching: IT, Marketing, or Operations' },
            totalAmount: { type: Type.NUMBER, description: 'The absolute total amount listed on the invoice' },
            lineItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  description: { type: Type.STRING, description: 'Item description' },
                  quantity: { type: Type.NUMBER, description: 'Number of units' },
                  unitPrice: { type: Type.NUMBER, description: 'Price per unit' },
                  total: { type: Type.NUMBER, description: 'Total price for this line item (qty * unit price)' }
                },
                required: ['description', 'quantity', 'unitPrice', 'total']
              }
            }
          },
          required: ['vendorName', 'invoiceNumber', 'invoiceDate', 'department', 'totalAmount', 'lineItems']
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) {
      throw new Error("Received empty response text from Gemini API.");
    }

    addLog('info', 'Received structured JSON response from Gemini API.', jsonText);

    const parsedJson = JSON.parse(jsonText);
    const validationResult = validateInvoiceSchema(parsedJson);

    if (validationResult.valid) {
      addLog('success', 'Structured data extracted and math validation checks passed successfully.', JSON.stringify(validationResult.parsed, null, 2));
      return { data: validationResult.parsed, logs };
    } else {
      // It's structured, but math check or schema field check failed.
      addLog('validation', 'Extracted JSON failed boundary checks.', validationResult.errors.join('\n'));
      return { data: validationResult.parsed || parsedJson, logs };
    }
  } catch (error: any) {
    addLog('error', `Failed to parse invoice using live API: ${error.message}`);
    return { data: null, logs };
  }
}

// Mock parsing for instant demonstration
export function runReaderMock(rawText: string): { data: InvoiceData | null; logs: LogEntry[] } {
  const logs: LogEntry[] = [];
  const addLog = (type: LogEntry['type'], msg: string, details?: string) => {
    logs.push({
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      agentName: 'The Reader',
      type,
      message: msg,
      details
    });
  };

  addLog('step', 'Starting mock invoice text parsing.');

  // Detect which invoice matches
  let extractedJson: any = null;

  if (rawText.includes('INV-2026-1042') || rawText.includes('TechCorp Solutions') && rawText.includes('4,500.00')) {
    addLog('info', 'Matching pattern: Invoice 1042 - TechCorp Solutions.');
    extractedJson = {
      vendorName: 'TechCorp Solutions',
      invoiceDate: '2026-07-01',
      invoiceNumber: 'INV-2026-1042',
      department: 'IT',
      totalAmount: 4500.00,
      lineItems: [
        { id: 'item-1', description: 'Cloud VM Server Instances (Standard tier)', quantity: 5, unitPrice: 600.00, total: 3000.00 },
        { id: 'item-2', description: 'Business Productivity Suite Licenses', quantity: 10, unitPrice: 150.00, total: 1500.00 }
      ]
    };
  } else if (rawText.includes('INV-2026-8891') || rawText.includes('Creative Agency Co')) {
    addLog('info', 'Matching pattern: Invoice 8891 - Creative Agency Co (Contains Math Error).');
    extractedJson = {
      vendorName: 'Creative Agency Co',
      invoiceDate: '2026-07-03',
      invoiceNumber: 'INV-2026-8891',
      department: 'Marketing',
      totalAmount: 5200.00,
      lineItems: [
        { id: 'item-1', description: 'Social Media Campaign Setup & Ad Management', quantity: 1, unitPrice: 3500.00, total: 3500.00 },
        { id: 'item-2', description: 'Graphic Design Support Hours (Contractor rate)', quantity: 2, unitPrice: 1100.00, total: 2200.00 }
      ]
    };
  } else if (rawText.includes('INV-2026-1056') || (rawText.includes('TechCorp Solutions') && rawText.includes('9,500.00'))) {
    addLog('info', 'Matching pattern: Invoice 1056 - TechCorp Solutions (Over IT Budget).');
    extractedJson = {
      vendorName: 'TechCorp Solutions',
      invoiceDate: '2026-07-04',
      invoiceNumber: 'INV-2026-1056',
      department: 'IT',
      totalAmount: 9500.00,
      lineItems: [
        { id: 'item-1', description: 'High-Performance GPU Workstations', quantity: 3, unitPrice: 2500.00, total: 7500.00 },
        { id: 'item-2', description: 'Smart Networking Switches (PoE+)', quantity: 2, unitPrice: 1000.00, total: 2000.00 }
      ]
    };
  } else if (rawText.includes('INV-2026-9901') || rawText.includes('MegaCorp Supplies')) {
    addLog('info', 'Matching pattern: Invoice 9901 - MegaCorp Supplies (Restricted Vendor).');
    extractedJson = {
      vendorName: 'MegaCorp Supplies',
      invoiceDate: '2026-07-05',
      invoiceNumber: 'INV-2026-9901',
      department: 'Operations',
      totalAmount: 400.00,
      lineItems: [
        { id: 'item-1', description: 'Ergonomic Mesh Office Desks', quantity: 2, unitPrice: 200.00, total: 400.00 }
      ]
    };
  } else {
    // Custom invoice fallback parsing (simple regex parser)
    addLog('warning', 'Unknown invoice text format. Executing fallback regex heuristic parser.');
    try {
      const vendorName = rawText.match(/vendor:\s*(.*)/i)?.[1] || rawText.match(/from:\s*(.*)/i)?.[1] || 'Unknown Vendor';
      const invoiceNumber = rawText.match(/invoice:\s*(#?\w+-\d+|\d+)/i)?.[1] || 'INV-TEMP';
      const invoiceDate = rawText.match(/date:\s*([\d-]+)/i)?.[1] || new Date().toISOString().split('T')[0];
      const department = rawText.match(/department:\s*(\w+)/i)?.[1] || 'IT';
      
      const totalMatch = rawText.match(/total:\s*\$?([\d,.]+)/i);
      const totalAmount = totalMatch ? parseFloat(totalMatch[1].replace(/,/g, '')) : 0;

      extractedJson = {
        vendorName,
        invoiceDate,
        invoiceNumber,
        department,
        totalAmount,
        lineItems: [
          { id: 'item-1', description: 'Parsed general service charge', quantity: 1, unitPrice: totalAmount, total: totalAmount }
        ]
      };
      addLog('info', `Fallback parsed details: Vendor: "${vendorName}", Total: $${totalAmount}`);
    } catch (e: any) {
      addLog('error', 'Fallback parsing failed. Generating mock valid fallback invoice data.');
      extractedJson = {
        vendorName: 'Default Tech Vendor',
        invoiceDate: new Date().toISOString().split('T')[0],
        invoiceNumber: 'INV-MOCK',
        department: 'IT',
        totalAmount: 100.00,
        lineItems: [{ id: 'item-1', description: 'Mock Default Services', quantity: 1, unitPrice: 100.00, total: 100.00 }]
      };
    }
  }

  const validationResult = validateInvoiceSchema(extractedJson);

  if (validationResult.valid) {
    addLog('success', 'Structured data extracted successfully.', JSON.stringify(validationResult.parsed, null, 2));
    return { data: validationResult.parsed, logs };
  } else {
    addLog('validation', 'Invoice failed mathematical boundary validation checks.', validationResult.errors.join('\n'));
    return { data: validationResult.parsed || extractedJson, logs };
  }
}
