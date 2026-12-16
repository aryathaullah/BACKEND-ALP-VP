import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { upcomingPaymentService } from '../services/upcoming-payment.service';
import {
  upcomingPaymentId,
  upcomingPaymentInput,
  upcomingPaymentQuery,
  upcomingPaymentUpdate,
} from '../validations/upcoming-payment.validation';
import { UpcomingPaymentListResponse, UpcomingPaymentResponse } from '../models/upcoming-payment.response';
import { ErrorResponse } from '../models/error.response';

function badRequest(res: Response, error: z.ZodError) {
  return res.status(400).json({ error: z.prettifyError(error) } satisfies ErrorResponse);
}

export async function list(req: Request, res: Response, next: NextFunction) {
  const query = upcomingPaymentQuery.safeParse(req.query);
  if (!query.success) {
    return badRequest(res, query.error);
  }
  try {
    return res.json((await upcomingPaymentService.list(res.locals.userId, query.data)) satisfies UpcomingPaymentListResponse);
  } catch (error) {
    return next(error);
  }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  const params = upcomingPaymentId.safeParse(req.params);
  if (!params.success) {
    return badRequest(res, params.error);
  }
  try {
    return res.json((await upcomingPaymentService.get(res.locals.userId, params.data.id)) satisfies UpcomingPaymentResponse);
  } catch (error) {
    return next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  const input = upcomingPaymentInput.safeParse(req.body);
  if (!input.success) {
    return badRequest(res, input.error);
  }
  try {
    return res.status(201).json((await upcomingPaymentService.create(res.locals.userId, input.data)) satisfies UpcomingPaymentResponse);
  } catch (error) {
    return next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  const params = upcomingPaymentId.safeParse(req.params);
  if (!params.success) {
    return badRequest(res, params.error);
  }
  const input = upcomingPaymentUpdate.safeParse(req.body);
  if (!input.success) {
    return badRequest(res, input.error);
  }
  try {
    return res.json((await upcomingPaymentService.update(res.locals.userId, params.data.id, input.data)) satisfies UpcomingPaymentResponse);
  } catch (error) {
    return next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  const params = upcomingPaymentId.safeParse(req.params);
  if (!params.success) {
    return badRequest(res, params.error);
  }
  try {
    await upcomingPaymentService.remove(res.locals.userId, params.data.id);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}
