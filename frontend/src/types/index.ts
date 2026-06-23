export interface User {
  id: number;
  username: string;
  displayName: string;
}

export interface Ledger {
  id: number;
  name: string;
  created_by: number;
  created_at: string;
  role: 'owner' | 'member';
  member_count?: number;
  members?: LedgerMember[];
}

export interface LedgerMember {
  id: number;
  username: string;
  display_name: string;
  role: 'owner' | 'member';
}

export interface Category {
  id: number;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
}

export interface Transaction {
  id: number;
  ledger_id: number;
  user_id: number;
  type: 'income' | 'expense';
  amount: number;
  category_id: number;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
  description?: string;
  date: string;
  created_at: string;
  user_name?: string;
}

export interface Stats {
  overview: {
    total_income: number;
    total_expense: number;
    balance: number;
  };
  byCategory: Array<{
    id: number;
    name: string;
    icon: string;
    color: string;
    type: string;
    total: number;
  }>;
  byMonth: Array<{
    month: string;
    income: number;
    expense: number;
  }>;
  byMember: Array<{
    id: number;
    display_name: string;
    income: number;
    expense: number;
  }>;
}
