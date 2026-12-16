import { z } from 'zod';
import { createDocument } from 'zod-openapi';
import { credentials, registration } from './auth.validation';
import { paymentInput } from './payment.validation';
import { profileInput } from './profile.validation';
import { transactionInput } from './transaction.validation';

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
  method: z.enum(['none']),
  trainingDays: z.number().int(),
}).meta({ id: 'BudgetToday' });

const transactionResponse = z.object({
  id: z.uuid(),
  type: z.enum(['INCOME', 'EXPENSE']),
  amount: z.number().int(),
  description: z.string(),
  category: z.string(),
  date: z.iso.datetime(),
}).meta({ id: 'Transaction' });

const paymentResponse = z.object({
  id: z.uuid(),
  name: z.string(),
  amount: z.number().int(),
  dueDate: z.iso.datetime(),
  status: z.string(),
  icon: z.string(),
}).meta({ id: 'Payment' });

const profileResponse = z.object({
  name: z.string(),
  email: z.string(),
  currency: z.string(),
  allowanceDay: z.number().int(),
  emergencyReserve: z.number().int(),
  notificationsEnabled: z.boolean(),
}).meta({ id: 'Profile' });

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
const notFound = error('Data not found');
const idPath = { path: z.object({ id: z.uuid() }) };

const crud = function crud(tag: string, input: z.ZodType, response: z.ZodType) {
  return {
    list: {
      get: {
        tags: [tag],
        summary: `List the user's ${tag.toLowerCase()}`,
        responses: { 200: json(z.array(response), tag), 401: unauthorized },
        security: secured,
      },
      post: {
        tags: [tag],
        summary: `Add to the user's ${tag.toLowerCase()}`,
        requestBody: body(input),
        responses: { 201: json(response, 'Created'), 400: error('Invalid data'), 401: unauthorized },
        security: secured,
      },
    },
    item: {
      put: {
        tags: [tag],
        summary: `Update one of the user's ${tag.toLowerCase()}`,
        requestParams: idPath,
        requestBody: body(input),
        responses: { 200: json(response, 'Updated'), 400: error('Invalid data'), 401: unauthorized, 404: notFound },
        security: secured,
      },
      delete: {
        tags: [tag],
        summary: `Delete one of the user's ${tag.toLowerCase()}`,
        requestParams: idPath,
        responses: { 204: { description: 'Deleted' }, 401: unauthorized, 404: notFound },
        security: secured,
      },
    },
  };
};

const transactionPaths = crud('Transactions', transactionInput, transactionResponse);
const paymentPaths = crud('Payments', paymentInput, paymentResponse);

export const openAPIDocument = createDocument({
  openapi: '3.1.0',
  info: {
    title: 'CanIBuy API',
    version: '0.1.0',
    description: 'Budget prediction API for the CanIBuy app',
  },
  tags: [{ name: 'Auth' }, { name: 'Profile' }, { name: 'Budget' }, { name: 'Transactions' }, { name: 'Payments' }],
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
        summary: 'Balance and bills until the next allowance',
        responses: {
          200: json(budgetTodayResponse, 'Budget for today'),
          401: unauthorized,
        },
        security: secured,
      },
    },
    '/profile': {
      get: {
        tags: ['Profile'],
        summary: 'Get the logged-in user profile',
        responses: { 200: json(profileResponse, 'Profile'), 401: unauthorized },
        security: secured,
      },
      put: {
        tags: ['Profile'],
        summary: 'Update one or more profile fields',
        requestBody: body(profileInput),
        responses: { 200: json(profileResponse, 'Updated'), 400: error('Invalid data'), 401: unauthorized, 409: error('Email already in use') },
        security: secured,
      },
    },
    '/transactions': transactionPaths.list,
    '/transactions/{id}': transactionPaths.item,
    '/payments': paymentPaths.list,
    '/payments/{id}': paymentPaths.item,
  },
});
