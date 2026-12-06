import 'dotenv/config';
import { prisma } from '../src/prisma';
import { authService } from '../src/services/auth.service';

const demoEmail = 'demo@canibuy.app';
const demoPassword = 'canibuy-demo';
const allowanceDay = 20;

let randomState = 42;
function random() {
  randomState = (randomState * 1664525 + 1013904223) % 4294967296;
  return randomState / 4294967296;
}

function pick<T>(items: T[]) {
  return items[Math.floor(random() * items.length)];
}

function roundRupiah(amount: number) {
  return Math.round(amount / 1000) * 1000;
}

function atTime(date: Date, hour: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, Math.floor(random() * 60));
}

function nextDate(today: Date, dayOfMonth: number) {
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), dayOfMonth);
  if (thisMonth >= today) {
    return thisMonth;
  }
  return new Date(today.getFullYear(), today.getMonth() + 1, dayOfMonth);
}

const weekdaySpending = [110000, 70000, 65000, 70000, 75000, 95000, 130000];

const expenseOptions = [
  { description: 'Makan siang kantin', category: 'Food' },
  { description: 'Makan malam', category: 'Food' },
  { description: 'Kopi', category: 'Food' },
  { description: 'Jajan', category: 'Food' },
  { description: 'Ojol ke kampus', category: 'Transport' },
  { description: 'Bensin motor', category: 'Transport' },
  { description: 'Belanja online', category: 'Shopping' },
  { description: 'Alat tulis', category: 'Shopping' },
];

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (existing) {
    await prisma.transaction.deleteMany({ where: { userId: existing.id } });
    await prisma.upcomingPayment.deleteMany({ where: { userId: existing.id } });
    await prisma.user.delete({ where: { id: existing.id } });
  }

  const registered = await authService.register(demoEmail, demoPassword);
  const user = await prisma.user.update({
    where: { id: registered.id },
    data: { name: 'Arya', currency: 'IDR', allowanceDay, emergencyReserve: 500000 },
  });

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const transactions = [];

  transactions.push({
    type: 'INCOME' as const,
    amount: 2000000,
    description: 'Saldo awal',
    category: 'Income',
    date: atTime(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 90), 8),
    userId: user.id,
  });

  for (let offset = 90; offset >= 1; offset--) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);

    if (date.getDate() === allowanceDay) {
      transactions.push({
        type: 'INCOME' as const,
        amount: 2500000,
        description: 'Uang saku bulanan',
        category: 'Income',
        date: atTime(date, 9),
        userId: user.id,
      });
    }

    if (offset % 30 === 15) {
      transactions.push({
        type: 'INCOME' as const,
        amount: 400000,
        description: 'Project freelance',
        category: 'Income',
        date: atTime(date, 15),
        userId: user.id,
      });
    }

    const dayOfCycle = (date.getDate() - allowanceDay + 31) % 31;
    let cycleFactor = 1;
    if (dayOfCycle < 5) {
      cycleFactor = 1.25;
    } else if (dayOfCycle > 24) {
      cycleFactor = 0.8;
    }
    const target = weekdaySpending[date.getDay()] * cycleFactor * (0.75 + random() * 0.5);
    const count = 1 + Math.floor(random() * 3);
    for (let index = 0; index < count; index++) {
      const option = pick(expenseOptions);
      transactions.push({
        type: 'EXPENSE' as const,
        amount: roundRupiah(target / count),
        description: option.description,
        category: option.category,
        date: atTime(date, 8 + index * 5),
        userId: user.id,
      });
    }
  }

  await prisma.transaction.createMany({ data: transactions });

  await prisma.upcomingPayment.createMany({
    data: [
      { name: 'Rent / Kos', amount: 800000, dueDate: nextDate(today, 5), status: 'Confirmed', icon: 'home', userId: user.id },
      { name: 'Internet Bill', amount: 150000, dueDate: nextDate(today, 12), status: 'AI suggested', icon: 'wifi', userId: user.id },
      { name: 'University Fee', amount: 500000, dueDate: nextDate(today, 15), status: 'Planned', icon: 'school', userId: user.id },
      { name: 'Music Subscription', amount: 55000, dueDate: nextDate(today, 18), status: 'Confirmed', icon: 'music', userId: user.id },
    ],
  });

  console.log(`Seeded ${transactions.length} transactions for ${demoEmail}`);
}

main()
  .catch(function onError(error) {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(function disconnect() {
    return prisma.$disconnect();
  });
