import { z } from 'zod';

export const profileInput = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254).toLowerCase(),
  currency: z.enum(['IDR', 'USD', 'SGD']),
  allowanceDay: z.number().int().min(1).max(31),
  emergencyReserve: z.number().int().min(0),
  notificationsEnabled: z.boolean(),
}).partial().strict();
