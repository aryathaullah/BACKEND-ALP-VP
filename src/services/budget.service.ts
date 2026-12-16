import { Transaction } from '@prisma/client';
import { prisma } from '../prisma';

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function nextAllowanceDate(date: Date, allowanceDay: number) {
  const thisMonth = new Date(date.getFullYear(), date.getMonth(), allowanceDay);
  if (thisMonth > date) {
    return thisMonth;
  }
  return new Date(date.getFullYear(), date.getMonth() + 1, allowanceDay);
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

export const budgetService = {
  async today(userId: string, now = new Date()) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const today = startOfDay(now);
    const nextAllowance = nextAllowanceDate(today, user.allowanceDay);
    const daysLeft = Math.round((nextAllowance.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));

    const transactions = await prisma.transaction.findMany({ where: { userId } });
    const payments = await prisma.upcomingPayment.findMany({
      where: { userId, dueDate: { gte: today, lt: nextAllowance } },
    });

    const balance = total(transactions, 'INCOME') - total(transactions, 'EXPENSE');
    const committed = payments.reduce(function sum(result, payment) {
      return result + payment.amount;
    }, 0);
    const spentToday = total(
      transactions.filter(function isToday(transaction) {
        return transaction.date >= today;
      }),
      'EXPENSE',
    );

    return {
      userName: user.name,
      balance,
      committed,
      emergencyReserve: user.emergencyReserve,
      freeMoney: balance - committed - user.emergencyReserve,
      daysLeft,
      nextAllowanceDate: nextAllowance,
      safeToSpendToday: 0,
      spentToday,
      remainingToday: 0,
      predictedSpending: 0,
      projectedEndBalance: 0,
      status: 'ON_TRACK',
      method: 'none',
      trainingDays: 0,
    };
  },
};
