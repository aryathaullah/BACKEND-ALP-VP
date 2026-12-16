import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { budgetService } from '../services/budget.service';
import { emptyBody, simulation } from '../validations/budget.validation';
import { BudgetTodayResponse, SimulationResponse } from '../models/budget.response';
import { ErrorResponse } from '../models/error.response';

export async function today(req: Request, res: Response, next: NextFunction) {
  const body = emptyBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: z.prettifyError(body.error) } satisfies ErrorResponse);
  }
  try {
    return res.json((await budgetService.today(res.locals.userId)) satisfies BudgetTodayResponse);
  } catch (error) {
    return next(error);
  }
}

export async function simulate(req: Request, res: Response, next: NextFunction) {
  const input = simulation.safeParse(req.body);
  if (!input.success) {
    return res.status(400).json({ error: z.prettifyError(input.error) } satisfies ErrorResponse);
  }
  try {
    return res.json((await budgetService.simulate(res.locals.userId, input.data.price)) satisfies SimulationResponse);
  } catch (error) {
    return next(error);
  }
}
