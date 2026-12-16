import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';
import { authService } from '../src/services/auth.service';
import { transactionService } from '../src/services/transaction.service';

process.env.JWT_SECRET = 'test-secret';
const userId = '11111111-1111-4111-8111-111111111111';
const transactionId = '22222222-2222-4222-8222-222222222222';
const authorization = `Bearer ${authService.token(userId)}`;

test('transaction endpoints require a token and validate input', async function transactionEndpoints(t) {
  const create = t.mock.method(transactionService, 'create', async function create(_userId: string, input: { externalId?: string }) {
    const transaction = { id: transactionId, ...input } as Awaited<ReturnType<typeof transactionService.create>>['transaction'];
    return { transaction, created: input.externalId !== 'seen-before' };
  });
  const summary = t.mock.method(transactionService, 'summary', async function summary() {
    return { income: 5000, expense: 2000, balance: 3000, count: 2, recent: [] };
  });
  const remove = t.mock.method(transactionService, 'remove', async function remove() {});

  assert.equal((await request(app).get('/transactions')).status, 401);

  const valid = { type: 'EXPENSE', amount: 20000, description: 'Kopi', category: 'Belanja', date: '2026-12-07T13:45:00+07:00' };
  assert.equal((await request(app).post('/transactions').set('Authorization', authorization).send({ ...valid, amount: -1 })).status, 400);
  assert.equal((await request(app).post('/transactions').set('Authorization', authorization).send({ ...valid, type: 'GIFT' })).status, 400);
  assert.equal((await request(app).post('/transactions').set('Authorization', authorization).send({ ...valid, extra: 1 })).status, 400);

  const created = await request(app).post('/transactions').set('Authorization', authorization).send(valid);
  assert.equal(created.status, 201);
  assert.equal(created.body.id, transactionId);
  assert.equal(create.mock.calls[0].arguments[0], userId);

  const imported = { ...valid, source: 'bca', externalId: 'seen-before' };
  assert.equal((await request(app).post('/transactions').set('Authorization', authorization).send(imported)).status, 200);
  assert.equal((await request(app).post('/transactions').set('Authorization', authorization).send({ ...imported, source: 'b c a' })).status, 400);
  assert.equal((await request(app).patch(`/transactions/${transactionId}`).set('Authorization', authorization).send({ externalId: 'x' })).status, 400);

  const summaryResponse = await request(app).get('/transactions/summary').set('Authorization', authorization);
  assert.equal(summaryResponse.status, 200);
  assert.equal(summaryResponse.body.balance, 3000);
  assert.equal(summary.mock.calls.length, 1);

  assert.equal((await request(app).patch(`/transactions/${transactionId}`).set('Authorization', authorization).send({})).status, 400);
  assert.equal((await request(app).delete('/transactions/not-a-uuid').set('Authorization', authorization)).status, 400);
  assert.equal((await request(app).delete(`/transactions/${transactionId}`).set('Authorization', authorization)).status, 204);
  assert.deepEqual(remove.mock.calls[0].arguments, [userId, transactionId]);
});
