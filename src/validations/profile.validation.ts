import { z } from 'zod';

export const profileUpdate = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254).toLowerCase(),
  currency: z.string().trim().min(3).max(3).toUpperCase(),
  /** Day of the month the allowance arrives (1-31). */
  allowanceDay: z.number().int().min(1).max(31),
  emergencyReserve: z.number().int().min(0),
  notificationsEnabled: z.boolean(),
}).partial().strict().refine(function hasField(value) {
  return Object.keys(value).length > 0;
}, { message: 'At least one field is required' });

export type ProfileUpdate = z.infer<typeof profileUpdate>;
