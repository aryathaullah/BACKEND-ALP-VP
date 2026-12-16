import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../src/prisma';
import { budgetService } from '../src/services/budget.service';

const userId = '11111111-1111-4111-8111-111111111111';
const now = new Date(2026, 11, 16, 12);

function transaction(type: 'INCOME' | 'EXPENSE', amount: number, date: Date) {
  return { id: `${type}-${amount}-${date.getTime()}`, userId, type, amount, date, description: '', category: '' };
}

function replace(t: import('node:test').TestContext, name: 'user' | 'transaction' | 'upcomingPayment', value: object) {
  const original = prisma[name];
  Object.defineProperty(prisma, name, { value, configurable: true, writable: true });
  t.after(function restore() {
    Object.defineProperty(prisma, name, { value: original, configurable: true, writable: true });
  });
}

function mockData(t: import('node:test').TestContext) {
  replace(t, 'user', {
    async findUniqueOrThrow() {
      return { id: userId, name: 'Arya', allowanceDay: 20, emergencyReserve: 100000 };
    },
  });
  replace(t, 'transaction', {
    async findMany() {
      return [
        transaction('INCOME', 1000000, new Date(2026, 11, 1, 9)),
        transaction('EXPENSE', 200000, new Date(2026, 11, 6, 9)),
        transaction('EXPENSE', 100000, new Date(2026, 11, 11, 9)),
        transaction('EXPENSE', 30000, new Date(2026, 11, 16, 9)),
      ];
    },
  });
  replace(t, 'upcomingPayment', {
    async findMany() {
      return [{ amount: 270000 }];
    },
  });
}

test('today splits free money evenly over the days left', async function today(t) {
  mockData(t);
  const budget = await budgetService.today(userId, now);

  assert.equal(budget.balance, 670000);
  assert.equal(budget.freeMoney, 300000);
  assert.equal(budget.daysLeft, 4);
  assert.equal(budget.spentToday, 30000);
  assert.equal(budget.safeToSpendToday, 82500);
  assert.equal(budget.remainingToday, 52500);
  assert.equal(budget.trainingDays, 10);
  assert.equal(budget.predictedSpending, 120000);
  assert.equal(budget.projectedEndBalance, 210000);
  assert.equal(budget.status, 'ON_TRACK');
});

test('simulate gives SAFE, CAREFUL or NOT_YET', async function simulate(t) {
  mockData(t);

  assert.equal((await budgetService.simulate(userId, 50000, now)).verdict, 'SAFE');

  const careful = await budgetService.simulate(userId, 150000, now);
  assert.equal(careful.verdict, 'CAREFUL');
  assert.equal(careful.tomorrowBudget, 50000);

  assert.equal((await budgetService.simulate(userId, 400000, now)).verdict, 'NOT_YET');
});
