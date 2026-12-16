import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';
import { authService } from '../src/services/auth.service';
import { toDueDate, upcomingPaymentService } from '../src/services/upcoming-payment.service';

process.env.JWT_SECRET = 'test-secret';
const userId = '11111111-1111-4111-8111-111111111111';
const paymentId = '33333333-3333-4333-8333-333333333333';
const authorization = `Bearer ${authService.token(userId)}`;

test('upcoming payment endpoints require a token and validate input', async function upcomingEndpoints(t) {
  const create = t.mock.method(upcomingPaymentService, 'create', async function create(_userId: string, input: object) {
    return { id: paymentId, ...input } as Awaited<ReturnType<typeof upcomingPaymentService.create>>;
  });
  const list = t.mock.method(upcomingPaymentService, 'list', async function list() {
    return { items: [], total: 0, totalAmount: 0 };
  });
  const update = t.mock.method(upcomingPaymentService, 'update', async function update(_userId: string, id: string, input: object) {
    return { id, ...input } as Awaited<ReturnType<typeof upcomingPaymentService.update>>;
  });
  const remove = t.mock.method(upcomingPaymentService, 'remove', async function remove() {});

  assert.equal((await request(app).get('/upcoming-payments')).status, 401);

  const valid = { name: 'Rent / Kos', amount: 800000, dueDate: '2026-12-20' };
  const post = function post(body: object) {
    return request(app).post('/upcoming-payments').set('Authorization', authorization).send(body);
  };
  assert.equal((await post({ ...valid, amount: 0 })).status, 400);
  assert.equal((await post({ ...valid, dueDate: '20 Dec 2026' })).status, 400);
  assert.equal((await post({ ...valid, name: '' })).status, 400);
  assert.equal((await post({ ...valid, extra: true })).status, 400);

  const created = await post(valid);
  assert.equal(created.status, 201);
  assert.equal(created.body.status, 'Planned');
  assert.equal(created.body.icon, 'home');
  assert.equal(create.mock.calls[0].arguments[0], userId);

  assert.equal((await post({ ...valid, dueDate: '2026-12-20T09:00:00+07:00', status: 'Confirmed', icon: 'wifi' })).status, 201);

  const listed = await request(app).get('/upcoming-payments').set('Authorization', authorization);
  assert.equal(listed.status, 200);
  assert.equal(list.mock.calls.length, 1);

  assert.equal((await request(app).patch(`/upcoming-payments/${paymentId}`).set('Authorization', authorization).send({})).status, 400);
  const patched = await request(app).patch(`/upcoming-payments/${paymentId}`).set('Authorization', authorization).send({ status: 'Confirmed' });
  assert.equal(patched.status, 200);
  assert.deepEqual(update.mock.calls[0].arguments, [userId, paymentId, { status: 'Confirmed' }]);

  assert.equal((await request(app).delete('/upcoming-payments/nope').set('Authorization', authorization)).status, 400);
  assert.equal((await request(app).delete(`/upcoming-payments/${paymentId}`).set('Authorization', authorization)).status, 204);
  assert.deepEqual(remove.mock.calls[0].arguments, [userId, paymentId]);
});

test('a plain due date is midnight in Jakarta', function plainDueDate() {
  assert.equal(toDueDate('2026-12-20').toISOString(), '2026-12-19T17:00:00.000Z');
  assert.equal(toDueDate('2026-12-20T09:00:00+07:00').toISOString(), '2026-12-20T02:00:00.000Z');
});
