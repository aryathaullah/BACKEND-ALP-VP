import { z } from 'zod';

export const upcomingPaymentInput = z.object({
  name: z.string().trim().min(1).max(100),
  amount: z.number().int().positive(),
  /** Date ("2026-12-20") or date-time with offset ("2026-12-20T00:00:00+07:00"). */
  dueDate: z.union([z.iso.date(), z.iso.datetime({ offset: true })]),
  status: z.string().trim().min(1).max(30).default('Planned'),
  icon: z.string().trim().min(1).max(30).default('home'),
}).strict();

export const upcomingPaymentUpdate = z.object({
  name: upcomingPaymentInput.shape.name,
  amount: upcomingPaymentInput.shape.amount,
  dueDate: upcomingPaymentInput.shape.dueDate,
  status: z.string().trim().min(1).max(30),
  icon: z.string().trim().min(1).max(30),
}).partial().strict().refine(function hasField(value) {
  return Object.keys(value).length > 0;
}, { message: 'At least one field is required' });

export const upcomingPaymentId = z.object({
  id: z.uuid(),
}).strict();

export const upcomingPaymentQuery = z.object({
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
}).strict();

export type UpcomingPaymentInput = z.infer<typeof upcomingPaymentInput>;
export type UpcomingPaymentUpdate = z.infer<typeof upcomingPaymentUpdate>;
export type UpcomingPaymentQuery = z.infer<typeof upcomingPaymentQuery>;
