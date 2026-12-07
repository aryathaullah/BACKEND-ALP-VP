import { z } from 'zod';
import { createDocument } from 'zod-openapi';
import { credentials, registration } from './auth.validation';
import { simulation } from './budget.validation';
import { summaryQuery, transactionInput, transactionQuery, transactionUpdate } from './transaction.validation';

const authResponse = z.object({
  accessToken: z.string().min(1),
}).meta({ id: 'AuthResponse' });

const errorResponse = z.object({
  error: z.string(),
}).meta({ id: 'ErrorResponse' });

const budgetTodayResponse = z.object({
  userName: z.string(),
  balance: z.number().int(),
  committed: z.number().int(),
  emergencyReserve: z.number().int(),
  freeMoney: z.number().int(),
  daysLeft: z.number().int(),
  nextAllowanceDate: z.iso.datetime(),
  safeToSpendToday: z.number().int(),
  spentToday: z.number().int(),
  remainingToday: z.number().int(),
  predictedSpending: z.number().int(),
  projectedEndBalance: z.number().int(),
  status: z.enum(['ON_TRACK', 'OVERSPENDING']),
  method: z.enum(['linear-regression', 'average']),
  trainingDays: z.number().int(),
}).meta({ id: 'BudgetToday' });

const simulationResponse = z.object({
  price: z.number().int(),
  verdict: z.enum(['SAFE', 'CAREFUL', 'NOT_YET']),
  safeToSpendBefore: z.number().int(),
  safeToSpendAfter: z.number().int(),
  projectedEndBalance: z.number().int(),
  nextAllowanceDate: z.iso.datetime(),
}).meta({ id: 'Simulation' });

const transactionResponse = z.object({
  id: z.uuid(),
  type: z.enum(['INCOME', 'EXPENSE']),
  amount: z.number().int(),
  description: z.string(),
  category: z.string(),
  date: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
}).meta({ id: 'Transaction' });

const transactionListResponse = z.object({
  items: z.array(transactionResponse),
  total: z.number().int(),
}).meta({ id: 'TransactionList' });

const cashflowSummaryResponse = z.object({
  income: z.number().int(),
  expense: z.number().int(),
  balance: z.number().int(),
  count: z.number().int(),
  recent: z.array(transactionResponse),
}).meta({ id: 'CashflowSummary' });

const idParam = z.object({ id: z.uuid() });

const json = function json(schema: z.ZodType, description: string) {
  return {
    description,
    content: {
      'application/json': { schema },
    },
  };
};

const error = function error(description: string) {
  return json(errorResponse, description);
};

const body = function body(schema: z.ZodType) {
  return {
    required: true,
    content: {
      'application/json': { schema },
    },
  };
};

const secured = [{ bearerAuth: [] }];
const unauthorized = error('Missing, invalid, or expired access token');

export const openAPIDocument = createDocument({
  openapi: '3.1.0',
  info: {
    title: 'CanIBuy API',
    version: '0.1.0',
    description: 'Budget prediction API for the CanIBuy app',
  },
  tags: [{ name: 'Auth' }, { name: 'Budget' }, { name: 'Transactions' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new account',
        requestBody: body(registration),
        responses: {
          201: json(authResponse, 'Registered'),
          400: error('Invalid registration data'),
          409: error('Email already in use'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login to an existing account',
        requestBody: body(credentials),
        responses: {
          200: json(authResponse, 'Logged in'),
          400: error('Invalid login data'),
          401: error('Invalid email or password'),
        },
      },
    },
    '/budget/today': {
      get: {
        tags: ['Budget'],
        summary: 'Predict how much the user can safely spend today',
        responses: {
          200: json(budgetTodayResponse, 'Budget for today'),
          401: unauthorized,
        },
        security: secured,
      },
    },
    '/budget/simulate': {
      post: {
        tags: ['Budget'],
        summary: 'Check whether the user can afford a purchase',
        requestBody: body(simulation),
        responses: {
          200: json(simulationResponse, 'Purchase simulation'),
          400: error('Invalid price'),
          401: unauthorized,
        },
        security: secured,
      },
    },
    '/transactions': {
      get: {
        tags: ['Transactions'],
        summary: 'List transactions, newest first',
        requestParams: { query: transactionQuery },
        responses: {
          200: json(transactionListResponse, 'Transactions'),
          400: error('Invalid filter'),
          401: unauthorized,
        },
        security: secured,
      },
      post: {
        tags: ['Transactions'],
        summary: 'Create a transaction',
        requestBody: body(transactionInput),
        responses: {
          201: json(transactionResponse, 'Created'),
          400: error('Invalid transaction'),
          401: unauthorized,
        },
        security: secured,
      },
    },
    '/transactions/summary': {
      get: {
        tags: ['Transactions'],
        summary: 'Total income, expense, balance and the latest transactions',
        requestParams: { query: summaryQuery },
        responses: {
          200: json(cashflowSummaryResponse, 'Cashflow summary'),
          400: error('Invalid filter'),
          401: unauthorized,
        },
        security: secured,
      },
    },
    '/transactions/{id}': {
      get: {
        tags: ['Transactions'],
        summary: 'Get one transaction',
        requestParams: { path: idParam },
        responses: {
          200: json(transactionResponse, 'Transaction'),
          401: unauthorized,
          404: error('Transaction not found'),
        },
        security: secured,
      },
      patch: {
        tags: ['Transactions'],
        summary: 'Update some fields of a transaction',
        requestParams: { path: idParam },
        requestBody: body(transactionUpdate),
        responses: {
          200: json(transactionResponse, 'Updated'),
          400: error('Invalid transaction'),
          401: unauthorized,
          404: error('Transaction not found'),
        },
        security: secured,
      },
      delete: {
        tags: ['Transactions'],
        summary: 'Delete a transaction',
        requestParams: { path: idParam },
        responses: {
          204: { description: 'Deleted' },
          401: unauthorized,
          404: error('Transaction not found'),
        },
        security: secured,
      },
    },
  },
});
