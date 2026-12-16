export interface TransactionResponse {
  id: string;
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  description: string;
  category: string;
  date: Date;
  source: string;
  externalId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TransactionListResponse {
  items: TransactionResponse[];
  total: number;
}

export interface CashflowSummaryResponse {
  income: number;
  expense: number;
  balance: number;
  count: number;
  recent: TransactionResponse[];
}
