import { Prisma, Transaction } from '@prisma/client';
import { prisma } from '../prisma';
import { TransactionResponse } from '../models/transaction.response';
import {
  SummaryQuery,
  TransactionInput,
  TransactionQuery,
  TransactionUpdate,
} from '../validations/transaction.validation';

function toResponse(transaction: Transaction): TransactionResponse {
  return {
    id: transaction.id,
    type: transaction.type,
    amount: transaction.amount,
    description: transaction.description,
    category: transaction.category,
    date: transaction.date,
    createdAt: transaction.createdAt,
    updatedAt: transaction.updatedAt,
  };
}

function dateRange(from?: string, to?: string): Prisma.DateTimeFilter | undefined {
  if (!from && !to) {
    return undefined;
  }
  return {
    ...(from ? { gte: new Date(from) } : {}),
    ...(to ? { lt: new Date(to) } : {}),
  };
}

function notFound() {
  return new Prisma.PrismaClientKnownRequestError('Transaction not found', {
    code: 'P2025',
    clientVersion: Prisma.prismaVersion.client,
  });
}

export const transactionService = {
  async list(userId: string, query: TransactionQuery) {
    const where: Prisma.TransactionWhereInput = {
      userId,
      type: query.type,
      date: dateRange(query.from, query.to),
    };
    const [items, total] = await prisma.$transaction([
      prisma.transaction.findMany({
        where,
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: query.limit,
        skip: query.offset,
      }),
      prisma.transaction.count({ where }),
    ]);
    return { items: items.map(toResponse), total };
  },

  async get(userId: string, id: string) {
    const transaction = await prisma.transaction.findFirst({ where: { id, userId } });
    if (!transaction) {
      throw notFound();
    }
    return toResponse(transaction);
  },

  async create(userId: string, input: TransactionInput) {
    const transaction = await prisma.transaction.create({
      data: {
        type: input.type,
        amount: input.amount,
        description: input.description,
        category: input.category,
        date: input.date ? new Date(input.date) : undefined,
        userId,
      },
    });
    return toResponse(transaction);
  },

  async update(userId: string, id: string, input: TransactionUpdate) {
    const { count } = await prisma.transaction.updateMany({
      where: { id, userId },
      data: {
        ...input,
        date: input.date ? new Date(input.date) : undefined,
      },
    });
    if (count === 0) {
      throw notFound();
    }
    return this.get(userId, id);
  },

  async remove(userId: string, id: string) {
    const { count } = await prisma.transaction.deleteMany({ where: { id, userId } });
    if (count === 0) {
      throw notFound();
    }
  },

  async summary(userId: string, query: SummaryQuery) {
    const where: Prisma.TransactionWhereInput = { userId, date: dateRange(query.from, query.to) };
    const [totals, count, recent] = await prisma.$transaction([
      prisma.transaction.groupBy({
        by: ['type'],
        where,
        orderBy: { type: 'asc' },
        _sum: { amount: true },
      }),
      prisma.transaction.count({ where }),
      prisma.transaction.findMany({
        where,
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: query.recent,
      }),
    ]);
    const sumOf = function sumOf(type: Transaction['type']) {
      return totals.find(function byType(row) {
        return row.type === type;
      })?._sum?.amount ?? 0;
    };
    const income = sumOf('INCOME');
    const expense = sumOf('EXPENSE');
    return { income, expense, balance: income - expense, count, recent: recent.map(toResponse) };
  },
};
