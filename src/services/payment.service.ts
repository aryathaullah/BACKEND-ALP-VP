import { UpcomingPayment } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../prisma';
import { paymentInput } from '../validations/payment.validation';
import { PaymentResponse } from '../models/payment.response';

type PaymentInput = z.infer<typeof paymentInput>;

function toResponse(payment: UpcomingPayment): PaymentResponse {
  return {
    id: payment.id,
    name: payment.name,
    amount: payment.amount,
    dueDate: payment.dueDate.toISOString(),
    status: payment.status,
    icon: payment.icon,
  };
}

function toData(input: PaymentInput) {
  return { ...input, dueDate: new Date(`${input.dueDate}T00:00:00+07:00`) };
}

export const paymentService = {
  async list(userId: string) {
    const payments = await prisma.upcomingPayment.findMany({ where: { userId }, orderBy: { dueDate: 'asc' } });
    return payments.map(toResponse);
  },
  async create(userId: string, input: PaymentInput) {
    const payment = await prisma.upcomingPayment.create({ data: { ...toData(input), userId } });
    return toResponse(payment);
  },
  async update(userId: string, id: string, input: PaymentInput) {
    const payment = await prisma.upcomingPayment.update({ where: { id, userId }, data: toData(input) });
    return toResponse(payment);
  },
  async remove(userId: string, id: string) {
    await prisma.upcomingPayment.delete({ where: { id, userId } });
  },
};
