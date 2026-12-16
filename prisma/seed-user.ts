import 'dotenv/config';
import { prisma } from '../src/prisma';
import { fillDemoData } from './demo-data';

const allowanceDay = 20;

async function main() {
  const email = process.argv[2];
  if (!email) {
    throw new Error('Usage: pnpm prisma:seed-user <email>');
  }
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  await prisma.transaction.deleteMany({ where: { userId: user.id } });
  await prisma.upcomingPayment.deleteMany({ where: { userId: user.id } });
  await prisma.user.update({ where: { id: user.id }, data: { allowanceDay, emergencyReserve: 500000 } });
  const count = await fillDemoData(user.id, allowanceDay);
  console.log(`Seeded ${count} transactions for ${email}`);
}

main()
  .catch(function onError(error) {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(function disconnect() {
    return prisma.$disconnect();
  });
