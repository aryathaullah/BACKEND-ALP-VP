import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { paymentService } from '../services/payment.service';
import { idParam } from '../validations/id.validation';
import { paymentInput } from '../validations/payment.validation';
import { PaymentResponse } from '../models/payment.response';
import { ErrorResponse } from '../models/error.response';

export async function list(_req: Request, res: Response, next: NextFunction) {
  try {
    return res.json((await paymentService.list(res.locals.userId)) satisfies PaymentResponse[]);
  } catch (error) {
    return next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  const input = paymentInput.safeParse(req.body);
  if (!input.success) {
    return res.status(400).json({ error: z.prettifyError(input.error) } satisfies ErrorResponse);
  }
  try {
    return res.status(201).json((await paymentService.create(res.locals.userId, input.data)) satisfies PaymentResponse);
  } catch (error) {
    return next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    return res.status(404).json({ error: 'Data not found' } satisfies ErrorResponse);
  }
  const input = paymentInput.safeParse(req.body);
  if (!input.success) {
    return res.status(400).json({ error: z.prettifyError(input.error) } satisfies ErrorResponse);
  }
  try {
    return res.json((await paymentService.update(res.locals.userId, id.data, input.data)) satisfies PaymentResponse);
  } catch (error) {
    return next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    return res.status(404).json({ error: 'Data not found' } satisfies ErrorResponse);
  }
  try {
    await paymentService.remove(res.locals.userId, id.data);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}
