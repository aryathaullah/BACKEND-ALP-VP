import { Transaction } from '@prisma/client';
import { prisma } from '../prisma';
import { predictionService, SpendingDay } from './prediction.service';

const oneDay = 24 * 60 * 60 * 1000;
const historyDays = 90;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function daysBetween(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / oneDay);
}

function lastAllowanceDate(date: Date, allowanceDay: number) {
  const thisMonth = new Date(date.getFullYear(), date.getMonth(), allowanceDay);
  if (thisMonth <= date) {
    return thisMonth;
  }
  return new Date(date.getFullYear(), date.getMonth() - 1, allowanceDay);
}

function nextAllowanceDate(date: Date, allowanceDay: number) {
  const last = lastAllowanceDate(date, allowanceDay);
  return new Date(last.getFullYear(), last.getMonth() + 1, allowanceDay);
}

function toSpendingDay(date: Date, allowanceDay: number, amount: number): SpendingDay {
  return {
    weekday: date.getDay(),
    dayOfCycle: daysBetween(lastAllowanceDate(date, allowanceDay), date),
    amount,
  };
}

function total(transactions: Transaction[], type: Transaction['type']) {
  return transactions
    .filter(function byType(transaction) {
      return transaction.type === type;
    })
    .reduce(function sum(result, transaction) {
      return result + transaction.amount;
    }, 0);
}

function spendingHistory(expenses: Transaction[], today: Date, allowanceDay: number) {
  if (expenses.length === 0) {
    return [];
  }
  const firstExpense = startOfDay(expenses[0].date);
  const start = new Date(Math.max(firstExpense.getTime(), addDays(today, -historyDays).getTime()));
  const history: SpendingDay[] = [];
  for (let date = start; date < today; date = addDays(date, 1)) {
    const next = addDays(date, 1);
    const amount = expenses
      .filter(function onDate(expense) {
        return expense.date >= date && expense.date < next;
      })
      .reduce(function sum(result, expense) {
        return result + expense.amount;
      }, 0);
    history.push(toSpendingDay(date, allowanceDay, amount));
  }
  return history;
}

async function calculate(userId: string, now: Date) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const today = startOfDay(now);
  const nextAllowance = nextAllowanceDate(today, user.allowanceDay);
  const daysLeft = daysBetween(today, nextAllowance);

  const transactions = await prisma.transaction.findMany({ where: { userId }, orderBy: { date: 'asc' } });
  const payments = await prisma.upcomingPayment.findMany({
    where: { userId, dueDate: { gte: today, lt: nextAllowance } },
  });

  const balance = total(transactions, 'INCOME') - total(transactions, 'EXPENSE');
  const committed = payments.reduce(function sum(result, payment) {
    return result + payment.amount;
  }, 0);
  const freeMoney = balance - committed - user.emergencyReserve;

  const expenses = transactions.filter(function isExpense(transaction) {
    return transaction.type === 'EXPENSE';
  });
  const spentToday = expenses
    .filter(function isToday(expense) {
      return expense.date >= today;
    })
    .reduce(function sum(result, expense) {
      return result + expense.amount;
    }, 0);

  const history = spendingHistory(expenses, today, user.allowanceDay);
  const futureDays = Array.from({ length: daysLeft }, function futureDay(_, index) {
    return toSpendingDay(addDays(today, index), user.allowanceDay, 0);
  });
  const { method, predictions } = predictionService.predict(history, futureDays);
  const predictedSpending = predictions.reduce(function sum(result, value) {
    return result + value;
  }, 0);

  return {
    user,
    nextAllowance,
    daysLeft,
    balance,
    committed,
    freeMoney,
    spentToday,
    budgetToday: freeMoney + spentToday,
    method,
    trainingDays: history.length,
    predictions,
    predictedSpending,
  };
}

function safeToSpend(budget: number, predictions: number[], predictedSpending: number, daysLeft: number) {
  const share = predictedSpending > 0 ? predictions[0] / predictedSpending : 1 / daysLeft;
  return Math.max(0, Math.round(budget * share));
}

export const budgetService = {
  async today(userId: string, now = new Date()) {
    const result = await calculate(userId, now);
    const safeToSpendToday = safeToSpend(result.budgetToday, result.predictions, result.predictedSpending, result.daysLeft);
    const projectedEndBalance = result.budgetToday - result.predictedSpending;

    return {
      userName: result.user.name,
      balance: result.balance,
      committed: result.committed,
      emergencyReserve: result.user.emergencyReserve,
      freeMoney: result.freeMoney,
      daysLeft: result.daysLeft,
      nextAllowanceDate: result.nextAllowance,
      safeToSpendToday,
      spentToday: result.spentToday,
      remainingToday: Math.max(0, safeToSpendToday - result.spentToday),
      predictedSpending: result.predictedSpending,
      projectedEndBalance,
      status: projectedEndBalance >= 0 ? 'ON_TRACK' : 'OVERSPENDING',
      method: result.method,
      trainingDays: result.trainingDays,
    };
  },

  async simulate(userId: string, price: number, now = new Date()) {
    const result = await calculate(userId, now);
    const safeBefore = safeToSpend(result.budgetToday, result.predictions, result.predictedSpending, result.daysLeft);
    const remainingToday = Math.max(0, safeBefore - result.spentToday);
    const budgetAfter = result.budgetToday - price;
    const safeAfter = safeToSpend(budgetAfter, result.predictions, result.predictedSpending, result.daysLeft);
    const projectedEndBalance = budgetAfter - result.predictedSpending;

    let verdict = 'NOT_YET';
    if (price <= remainingToday) {
      verdict = 'SAFE';
    } else if (projectedEndBalance >= 0) {
      verdict = 'CAREFUL';
    }

    return {
      price,
      verdict,
      safeToSpendBefore: safeBefore,
      safeToSpendAfter: safeAfter,
      projectedEndBalance,
      nextAllowanceDate: result.nextAllowance,
    };
  },
};
