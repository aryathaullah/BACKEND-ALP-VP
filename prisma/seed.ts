import 'dotenv/config';
import { prisma } from '../src/prisma';
import { authService } from '../src/services/auth.service';
import { fillDemoData } from './demo-data';

const demoEmail = 'demo@canibuy.app';
const demoPassword = 'canibuy-demo';
const allowanceDay = 20;

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (existing) {
    await prisma.transaction.deleteMany({ where: { userId: existing.id } });
    await prisma.upcomingPayment.deleteMany({ where: { userId: existing.id } });
    await prisma.user.delete({ where: { id: existing.id } });
  }

  const registered = await authService.register('Arya', demoEmail, demoPassword);
  const user = await prisma.user.update({
    where: { id: registered.id },
    data: { name: 'Arya', currency: 'IDR', allowanceDay, emergencyReserve: 500000 },
  });

  const count = await fillDemoData(user.id, allowanceDay);

  console.log(`Seeded ${count} transactions for ${demoEmail}`);
}

main()
  .catch(function onError(error) {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(function disconnect() {
    return prisma.$disconnect();
  });
