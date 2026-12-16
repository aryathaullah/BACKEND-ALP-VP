import { Transaction } from '@prisma/client';
import { prisma } from '../prisma';

const oneDay = 24 * 60 * 60 * 1000;
const averageDays = 30;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysBetween(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / oneDay);
}

function nextAllowanceDate(date: Date, allowanceDay: number) {
  const thisMonth = new Date(date.getFullYear(), date.getMonth(), allowanceDay);
  if (thisMonth > date) {
    return thisMonth;
  }
  return new Date(date.getFullYear(), date.getMonth() + 1, allowanceDay);
}

function sum(transactions: Transaction[]) {
  return transactions.reduce(function add(result, transaction) {
    return result + transaction.amount;
  }, 0);
}

function averageDailySpending(expenses: Transaction[], today: Date) {
  const past = expenses.filter(function beforeToday(expense) {
    return expense.date < today;
  });
  if (past.length === 0) {
    return { average: 0, days: 0 };
  }
  const firstDay = past.reduce(function earliest(result, expense) {
    return expense.date < result ? expense.date : result;
  }, past[0].date);
  const days = Math.max(1, Math.min(averageDays, daysBetween(firstDay, today)));
  const from = new Date(today.getTime() - days * oneDay);
  const recent = past.filter(function inWindow(expense) {
    return expense.date >= from;
  });
  return { average: sum(recent) / days, days };
}

async function calculate(userId: string, now: Date) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const today = startOfDay(now);
  const nextAllowance = nextAllowanceDate(today, user.allowanceDay);
  const daysLeft = daysBetween(today, nextAllowance);

  const transactions = await prisma.transaction.findMany({ where: { userId } });
  const payments = await prisma.upcomingPayment.findMany({
    where: { userId, dueDate: { gte: today, lt: nextAllowance } },
  });

  const income = transactions.filter(function isIncome(transaction) {
    return transaction.type === 'INCOME';
  });
  const expenses = transactions.filter(function isExpense(transaction) {
    return transaction.type === 'EXPENSE';
  });
  const spentToday = sum(expenses.filter(function isToday(expense) {
    return expense.date >= today;
  }));

  const balance = sum(income) - sum(expenses);
  const committed = payments.reduce(function add(result, payment) {
    return result + payment.amount;
  }, 0);
  const freeMoney = balance - committed - user.emergencyReserve;
  const budgetToday = freeMoney + spentToday;
  const safeToSpendToday = Math.max(0, Math.round(budgetToday / daysLeft));
  const remainingToday = Math.max(0, safeToSpendToday - spentToday);

  const { average, days } = averageDailySpending(expenses, today);
  const predictedSpending = Math.round(average * daysLeft);
  const projectedEndBalance = budgetToday - predictedSpending;

  return {
    user,
    balance,
    committed,
    freeMoney,
    daysLeft,
    nextAllowance,
    safeToSpendToday,
    spentToday,
    remainingToday,
    predictedSpending,
    projectedEndBalance,
    averageDays: days,
  };
}

export const budgetService = {
  async today(userId: string, now = new Date()) {
    const result = await calculate(userId, now);
    return {
      userName: result.user.name,
      balance: result.balance,
      committed: result.committed,
      emergencyReserve: result.user.emergencyReserve,
      freeMoney: result.freeMoney,
      daysLeft: result.daysLeft,
      nextAllowanceDate: result.nextAllowance,
      safeToSpendToday: result.safeToSpendToday,
      spentToday: result.spentToday,
      remainingToday: result.remainingToday,
      predictedSpending: result.predictedSpending,
      projectedEndBalance: result.projectedEndBalance,
      status: result.projectedEndBalance >= 0 ? 'ON_TRACK' : 'OVERSPENDING',
      method: 'equal-split',
      trainingDays: result.averageDays,
    };
  },

  async simulate(userId: string, price: number, now = new Date()) {
    const result = await calculate(userId, now);
    const daysAfterToday = result.daysLeft - 1;
    const tomorrowBudget = daysAfterToday > 0
      ? Math.max(0, Math.round((result.freeMoney - price) / daysAfterToday))
      : 0;

    let verdict = 'NOT_YET';
    if (price <= result.remainingToday) {
      verdict = 'SAFE';
    } else if (price <= result.freeMoney) {
      verdict = 'CAREFUL';
    }

    return {
      price,
      verdict,
      remainingTodayBefore: result.remainingToday,
      remainingTodayAfter: Math.max(0, result.remainingToday - price),
      tomorrowBudget,
      projectedEndBalance: result.projectedEndBalance - price,
      nextAllowanceDate: result.nextAllowance,
    };
  },
};
