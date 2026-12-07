import { z } from 'zod';

const transactionType = z.enum(['INCOME', 'EXPENSE']);

export const transactionInput = z.object({
  type: transactionType,
  amount: z.number().int().positive(),
  description: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(60),
  date: z.iso.datetime({ offset: true }).optional(),
}).strict();

export const transactionUpdate = transactionInput.partial().strict().refine(function hasField(value) {
  return Object.keys(value).length > 0;
}, { message: 'At least one field is required' });

export const transactionId = z.object({
  id: z.uuid(),
}).strict();

export const transactionQuery = z.object({
  type: transactionType.optional(),
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
}).strict();

export const summaryQuery = z.object({
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
  recent: z.coerce.number().int().min(0).max(50).default(5),
}).strict();

export type TransactionInput = z.infer<typeof transactionInput>;
export type TransactionUpdate = z.infer<typeof transactionUpdate>;
export type TransactionQuery = z.infer<typeof transactionQuery>;
export type SummaryQuery = z.infer<typeof summaryQuery>;
