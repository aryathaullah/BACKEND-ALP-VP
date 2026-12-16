import { z } from 'zod';

export const emptyBody = z.object({}).strict().optional();
