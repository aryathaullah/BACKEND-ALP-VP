import { Transaction } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../prisma';
import { transactionInput } from '../validations/transaction.validation';
import { TransactionResponse } from '../models/transaction.response';

type TransactionInput = z.infer<typeof transactionInput>;

function toResponse(transaction: Transaction): TransactionResponse {
  return {
    id: transaction.id,
    type: transaction.type,
    amount: transaction.amount,
    description: transaction.description,
    category: transaction.category,
    date: transaction.date.toISOString(),
  };
}

export const transactionService = {
  async list(userId: string) {
    const transactions = await prisma.transaction.findMany({ where: { userId }, orderBy: { date: 'desc' } });
    return transactions.map(toResponse);
  },
  async create(userId: string, input: TransactionInput) {
    const transaction = await prisma.transaction.create({
      data: { ...input, date: input.date ? new Date(input.date) : new Date(), userId },
    });
    return toResponse(transaction);
  },
  async update(userId: string, id: string, input: TransactionInput) {
    const transaction = await prisma.transaction.update({
      where: { id, userId },
      data: { ...input, date: input.date ? new Date(input.date) : undefined },
    });
    return toResponse(transaction);
  },
  async remove(userId: string, id: string) {
    await prisma.transaction.delete({ where: { id, userId } });
  },
};
