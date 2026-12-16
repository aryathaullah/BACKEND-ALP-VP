import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';
import { authService } from '../src/services/auth.service';
import { budgetService } from '../src/services/budget.service';

process.env.JWT_SECRET = 'test-secret';
const userId = '11111111-1111-4111-8111-111111111111';
const authorization = `Bearer ${authService.token(userId)}`;

test('budget endpoints require a token and validate input', async function budgetEndpoints(t) {
  const today = t.mock.method(budgetService, 'today', async function today() {
    return { safeToSpendToday: 100000 } as Awaited<ReturnType<typeof budgetService.today>>;
  });
  const simulate = t.mock.method(budgetService, 'simulate', async function simulate(_userId: string, price: number) {
    return { price, verdict: 'SAFE' } as Awaited<ReturnType<typeof budgetService.simulate>>;
  });

  assert.equal((await request(app).get('/budget/today')).status, 401);

  const todayResponse = await request(app).get('/budget/today').set('Authorization', authorization);
  assert.equal(todayResponse.status, 200);
  assert.equal(todayResponse.body.safeToSpendToday, 100000);
  assert.equal(today.mock.calls[0].arguments[0], userId);

  assert.equal((await request(app).post('/budget/simulate').set('Authorization', authorization).send({ price: -1 })).status, 400);
  assert.equal((await request(app).post('/budget/simulate').set('Authorization', authorization).send({ price: '50000' })).status, 400);

  const simulateResponse = await request(app).post('/budget/simulate').set('Authorization', authorization).send({ price: 50000 });
  assert.equal(simulateResponse.status, 200);
  assert.deepEqual(simulateResponse.body, { price: 50000, verdict: 'SAFE' });
  assert.equal(simulate.mock.calls.length, 1);
});
