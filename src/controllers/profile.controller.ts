import { Prisma } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { profileService } from '../services/profile.service';
import { profileUpdate } from '../validations/profile.validation';
import { ProfileResponse } from '../models/profile.response';
import { ErrorResponse } from '../models/error.response';

export async function get(_req: Request, res: Response, next: NextFunction) {
  try {
    return res.json((await profileService.get(res.locals.userId)) satisfies ProfileResponse);
  } catch (error) {
    return next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  const input = profileUpdate.safeParse(req.body);
  if (!input.success) {
    return res.status(400).json({ error: z.prettifyError(input.error) } satisfies ErrorResponse);
  }
  try {
    return res.json((await profileService.update(res.locals.userId, input.data)) satisfies ProfileResponse);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return res.status(409).json({ error: 'Email is already registered' } satisfies ErrorResponse);
    }
    return next(error);
  }
}
