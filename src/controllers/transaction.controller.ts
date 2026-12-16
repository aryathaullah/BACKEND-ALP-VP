import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { transactionService } from '../services/transaction.service';
import {
  summaryQuery,
  transactionId,
  transactionInput,
  transactionQuery,
  transactionUpdate,
} from '../validations/transaction.validation';
import {
  CashflowSummaryResponse,
  TransactionListResponse,
  TransactionResponse,
} from '../models/transaction.response';
import { ErrorResponse } from '../models/error.response';

function badRequest(res: Response, error: z.ZodError) {
  return res.status(400).json({ error: z.prettifyError(error) } satisfies ErrorResponse);
}

export async function list(req: Request, res: Response, next: NextFunction) {
  const query = transactionQuery.safeParse(req.query);
  if (!query.success) {
    return badRequest(res, query.error);
  }
  try {
    return res.json((await transactionService.list(res.locals.userId, query.data)) satisfies TransactionListResponse);
  } catch (error) {
    return next(error);
  }
}

export async function summary(req: Request, res: Response, next: NextFunction) {
  const query = summaryQuery.safeParse(req.query);
  if (!query.success) {
    return badRequest(res, query.error);
  }
  try {
    return res.json((await transactionService.summary(res.locals.userId, query.data)) satisfies CashflowSummaryResponse);
  } catch (error) {
    return next(error);
  }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  const params = transactionId.safeParse(req.params);
  if (!params.success) {
    return badRequest(res, params.error);
  }
  try {
    return res.json((await transactionService.get(res.locals.userId, params.data.id)) satisfies TransactionResponse);
  } catch (error) {
    return next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  const input = transactionInput.safeParse(req.body);
  if (!input.success) {
    return badRequest(res, input.error);
  }
  try {
    const { transaction, created } = await transactionService.create(res.locals.userId, input.data);
    return res.status(created ? 201 : 200).json(transaction satisfies TransactionResponse);
  } catch (error) {
    return next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  const params = transactionId.safeParse(req.params);
  if (!params.success) {
    return badRequest(res, params.error);
  }
  const input = transactionUpdate.safeParse(req.body);
  if (!input.success) {
    return badRequest(res, input.error);
  }
  try {
    return res.json((await transactionService.update(res.locals.userId, params.data.id, input.data)) satisfies TransactionResponse);
  } catch (error) {
    return next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  const params = transactionId.safeParse(req.params);
  if (!params.success) {
    return badRequest(res, params.error);
  }
  try {
    await transactionService.remove(res.locals.userId, params.data.id);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}
