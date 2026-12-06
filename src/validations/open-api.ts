import { z } from 'zod';
import { createDocument } from 'zod-openapi';
import { credentials, registration } from './auth.validation';
import { simulation } from './budget.validation';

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
  tags: [{ name: 'Auth' }, { name: 'Budget' }],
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
  },
});
