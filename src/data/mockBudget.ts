import { Budget } from '../types';

export const mockBudgets: Budget[] = [
  {
    department: 'IT',
    totalLimit: 50000,
    spent: 42000,
    currency: 'USD'
  },
  {
    department: 'Marketing',
    totalLimit: 30000,
    spent: 15000,
    currency: 'USD'
  },
  {
    department: 'Operations',
    totalLimit: 20000,
    spent: 19500,
    currency: 'USD'
  }
];

export const restrictedVendors = [
  {
    name: 'MegaCorp Supplies',
    reason: 'Requires pre-approved Master Services Agreement (MSA) and CTO co-signature.',
    severity: 'high'
  },
  {
    name: 'Shady Sales LLC',
    reason: 'Under legal audit; procurement frozen.',
    severity: 'critical'
  }
];

export interface VendorContact {
  name: string;
  email: string;
}

export const vendorContacts: Record<string, VendorContact> = {
  'TechCorp Solutions': { name: 'Alice Smith', email: 'billing@techcorp-solutions.com' },
  'MegaCorp Supplies': { name: 'Bob Johnson', email: 'accounts@megacorpsupplies.com' },
  'Creative Agency Co': { name: 'Clara Oswald', email: 'invoices@creativeagency.co' },
  'Shady Sales LLC': { name: 'Dodgy Dan', email: 'dan@shadysales.com' },
  'Default': { name: 'Accounts Payable', email: 'billing@vendor-system.com' }
};
