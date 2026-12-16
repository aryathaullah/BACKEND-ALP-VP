import { z } from 'zod';

export const transactionInput = z.object({
  type: z.enum(['INCOME', 'EXPENSE']),
  amount: z.number().int().positive(),
  description: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(50),
  date: z.iso.datetime().optional(),
}).strict();
