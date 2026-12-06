import { z } from 'zod';

export const simulation = z.object({
  price: z.number().int().positive(),
}).strict();

export const emptyBody = z.object({}).strict().optional();
