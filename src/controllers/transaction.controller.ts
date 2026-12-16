import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { transactionService } from '../services/transaction.service';
import { idParam } from '../validations/id.validation';
import { transactionInput } from '../validations/transaction.validation';
import { TransactionResponse } from '../models/transaction.response';
import { ErrorResponse } from '../models/error.response';

export async function list(_req: Request, res: Response, next: NextFunction) {
  try {
    return res.json((await transactionService.list(res.locals.userId)) satisfies TransactionResponse[]);
  } catch (error) {
    return next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  const input = transactionInput.safeParse(req.body);
  if (!input.success) {
    return res.status(400).json({ error: z.prettifyError(input.error) } satisfies ErrorResponse);
  }
  try {
    return res.status(201).json((await transactionService.create(res.locals.userId, input.data)) satisfies TransactionResponse);
  } catch (error) {
    return next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    return res.status(404).json({ error: 'Data not found' } satisfies ErrorResponse);
  }
  const input = transactionInput.safeParse(req.body);
  if (!input.success) {
    return res.status(400).json({ error: z.prettifyError(input.error) } satisfies ErrorResponse);
  }
  try {
    return res.json((await transactionService.update(res.locals.userId, id.data, input.data)) satisfies TransactionResponse);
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
    await transactionService.remove(res.locals.userId, id.data);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}
