import { Prisma, UpcomingPayment } from '@prisma/client';
import { prisma } from '../prisma';
import { UpcomingPaymentResponse } from '../models/upcoming-payment.response';
import {
  UpcomingPaymentInput,
  UpcomingPaymentQuery,
  UpcomingPaymentUpdate,
} from '../validations/upcoming-payment.validation';

function toResponse(payment: UpcomingPayment): UpcomingPaymentResponse {
  return {
    id: payment.id,
    name: payment.name,
    amount: payment.amount,
    dueDate: payment.dueDate,
    status: payment.status,
    icon: payment.icon,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}

/** A plain date such as "2026-12-20" is stored as midnight Jakarta time. */
export function toDueDate(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00+07:00`);
  }
  return new Date(value);
}

function notFound() {
  return new Prisma.PrismaClientKnownRequestError('Upcoming payment not found', {
    code: 'P2025',
    clientVersion: Prisma.prismaVersion.client,
  });
}

export const upcomingPaymentService = {
  async list(userId: string, query: UpcomingPaymentQuery) {
    const dueDate = query.from || query.to
      ? { ...(query.from ? { gte: new Date(query.from) } : {}), ...(query.to ? { lt: new Date(query.to) } : {}) }
      : undefined;
    const items = await prisma.upcomingPayment.findMany({
      where: { userId, dueDate },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
    });
    const totalAmount = items.reduce(function add(sum, item) {
      return sum + item.amount;
    }, 0);
    return { items: items.map(toResponse), total: items.length, totalAmount };
  },

  async get(userId: string, id: string) {
    const payment = await prisma.upcomingPayment.findFirst({ where: { id, userId } });
    if (!payment) {
      throw notFound();
    }
    return toResponse(payment);
  },

  async create(userId: string, input: UpcomingPaymentInput) {
    const payment = await prisma.upcomingPayment.create({
      data: {
        name: input.name,
        amount: input.amount,
        dueDate: toDueDate(input.dueDate),
        status: input.status,
        icon: input.icon,
        userId,
      },
    });
    return toResponse(payment);
  },

  async update(userId: string, id: string, input: UpcomingPaymentUpdate) {
    const { count } = await prisma.upcomingPayment.updateMany({
      where: { id, userId },
      data: {
        ...input,
        dueDate: input.dueDate ? toDueDate(input.dueDate) : undefined,
      },
    });
    if (count === 0) {
      throw notFound();
    }
    return this.get(userId, id);
  },

  async remove(userId: string, id: string) {
    const { count } = await prisma.upcomingPayment.deleteMany({ where: { id, userId } });
    if (count === 0) {
      throw notFound();
    }
  },
};
