import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';
import { authService } from '../src/services/auth.service';
import { profileService } from '../src/services/profile.service';

process.env.JWT_SECRET = 'test-secret';
const userId = '11111111-1111-4111-8111-111111111111';
const authorization = `Bearer ${authService.token(userId)}`;
const profile = {
  id: userId,
  email: 'demo@canibuy.app',
  name: 'Arya',
  currency: 'IDR',
  allowanceDay: 20,
  emergencyReserve: 500000,
  notificationsEnabled: true,
};

test('profile endpoints read and update the signed-in user', async function profileEndpoints(t) {
  t.mock.method(profileService, 'get', async function get() {
    return profile;
  });
  const update = t.mock.method(profileService, 'update', async function update(_userId: string, input: object) {
    return { ...profile, ...input };
  });

  assert.equal((await request(app).get('/profile')).status, 401);
  const got = await request(app).get('/profile').set('Authorization', authorization);
  assert.equal(got.status, 200);
  assert.equal(got.body.allowanceDay, 20);

  const patch = function patch(body: object) {
    return request(app).patch('/profile').set('Authorization', authorization).send(body);
  };
  assert.equal((await patch({})).status, 400);
  assert.equal((await patch({ allowanceDay: 32 })).status, 400);
  assert.equal((await patch({ emergencyReserve: -1 })).status, 400);
  assert.equal((await patch({ email: 'not-an-email' })).status, 400);
  assert.equal((await patch({ passwordHash: 'x' })).status, 400);

  const updated = await patch({ name: 'Darren', allowanceDay: 25, currency: 'idr' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.name, 'Darren');
  assert.deepEqual(update.mock.calls[0].arguments, [userId, { name: 'Darren', allowanceDay: 25, currency: 'IDR' }]);
});
