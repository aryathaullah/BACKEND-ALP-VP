import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';
import { authService } from '../src/services/auth.service';
import { budgetService } from '../src/services/budget.service';

process.env.JWT_SECRET = 'test-secret';
const userId = '11111111-1111-4111-8111-111111111111';
const authorization = `Bearer ${authService.token(userId)}`;

test('budget today requires a token', async function budgetToday(t) {
  const today = t.mock.method(budgetService, 'today', async function today() {
    return { safeToSpendToday: 0 } as Awaited<ReturnType<typeof budgetService.today>>;
  });

  assert.equal((await request(app).get('/budget/today')).status, 401);

  const response = await request(app).get('/budget/today').set('Authorization', authorization);
  assert.equal(response.status, 200);
  assert.equal(response.body.safeToSpendToday, 0);
  assert.equal(today.mock.calls[0].arguments[0], userId);
});
