import { z } from 'zod';

export const paymentInput = z.object({
  name: z.string().trim().min(1).max(100),
  amount: z.number().int().positive(),
  dueDate: z.iso.date(),
  status: z.enum(['Planned', 'Confirmed', 'Paid']),
  icon: z.string().trim().min(1).max(30),
}).strict();
