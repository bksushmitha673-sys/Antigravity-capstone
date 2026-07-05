export interface SampleInvoice {
  id: string;
  name: string;
  description: string;
  rawText: string;
}

export const sampleInvoices: SampleInvoice[] = [
  {
    id: 'invoice-valid',
    name: 'Invoice 1042 - TechCorp Solutions (Valid & Approved)',
    description: 'IT purchase within budget limits. Mathematical checks will pass.',
    rawText: `==================================================
INVOICE: #INV-2026-1042
DATE: 2026-07-01
VENDOR: TechCorp Solutions
DEPARTMENT: IT
==================================================

BILL TO:
Acme Corporation
123 Enterprise Way

ITEMS:
--------------------------------------------------
1. Cloud VM Server Instances (Standard tier)
   Qty: 5    | Unit Price: $600.00   | Total: $3000.00
2. Business Productivity Suite Licenses
   Qty: 10   | Unit Price: $150.00   | Total: $1500.00
--------------------------------------------------

INVOICE TOTAL: $4,500.00
Payment terms: Net 30
Thank you for your business!`
  },
  {
    id: 'invoice-math-error',
    name: 'Invoice 8891 - Creative Agency Co (Math Discrepancy)',
    description: 'Marketing invoice where line items sum to $5,700, but printed total is $5,200.',
    rawText: `==================================================
INVOICE: #INV-2026-8891
DATE: 2026-07-03
VENDOR: Creative Agency Co
DEPARTMENT: Marketing
==================================================

BILL TO:
Acme Corporation
123 Enterprise Way

ITEMS:
--------------------------------------------------
1. Social Media Campaign Setup & Ad Management
   Qty: 1    | Unit Price: $3500.00  | Total: $3500.00
2. Graphic Design Support Hours (Contractor rate)
   Qty: 2    | Unit Price: $1100.00  | Total: $2200.00
--------------------------------------------------

INVOICE TOTAL: $5,200.00
Payment terms: Net 15
Please remit payments via bank transfer.`
  },
  {
    id: 'invoice-over-budget',
    name: 'Invoice 1056 - TechCorp Solutions (Over IT Budget)',
    description: 'IT invoice for hardware upgrades totaling $9,500. IT budget limit allows only $8,000 remaining.',
    rawText: `==================================================
INVOICE: #INV-2026-1056
DATE: 2026-07-04
VENDOR: TechCorp Solutions
DEPARTMENT: IT
==================================================

BILL TO:
Acme Corporation
123 Enterprise Way

ITEMS:
--------------------------------------------------
1. High-Performance GPU Workstations
   Qty: 3    | Unit Price: $2500.00  | Total: $7500.00
2. Smart Networking Switches (PoE+)
   Qty: 2    | Unit Price: $1000.00  | Total: $2000.00
--------------------------------------------------

INVOICE TOTAL: $9,500.00
Payment terms: Net 30`
  },
  {
    id: 'invoice-restricted-vendor',
    name: 'Invoice 9901 - MegaCorp Supplies (Restricted Vendor Policy)',
    description: 'Operations invoice for office desks. Amount is within budget ($400 < $500 remaining), but vendor is restricted.',
    rawText: `==================================================
INVOICE: #INV-2026-9901
DATE: 2026-07-05
VENDOR: MegaCorp Supplies
DEPARTMENT: Operations
==================================================

BILL TO:
Acme Corporation
123 Enterprise Way

ITEMS:
--------------------------------------------------
1. Ergonomic Mesh Office Desks
   Qty: 2    | Unit Price: $200.00   | Total: $400.00
--------------------------------------------------

INVOICE TOTAL: $400.00
Payment terms: Net 30`
  }
];
