import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { prisma } from '../src/prisma';

async function main() {
  const [email, file] = process.argv.slice(2);
  if (!email || !file) {
    throw new Error('Usage: pnpm prisma:import <email> <file.csv>');
  }
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  const rows = readFileSync(file, 'utf8').trim().split(/\r?\n/).slice(1);
  const data = rows.map(function toTransaction(row) {
    const [date, type, amount, description, category] = row.split(',');
    return {
      userId: user.id,
      type: type as 'INCOME' | 'EXPENSE',
      amount: Number(amount),
      description,
      category,
      date: new Date(`${date}T12:00:00+07:00`),
    };
  });
  const { count } = await prisma.transaction.createMany({ data });
  console.log(`Imported ${count} transactions for ${email}`);
}

main()
  .catch(function onError(error) {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(function disconnect() {
    return prisma.$disconnect();
  });
