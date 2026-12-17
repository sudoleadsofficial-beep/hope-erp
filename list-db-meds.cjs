const { PrismaClient } = require('./apps/api/node_modules/@prisma/client');
const p = new PrismaClient();

async function run() {
  const meds = await p.medicine.findMany({
    select: { id: true, name: true, category: true, quantity: true, reorderLevel: true }
  });
  console.log(`Total medicines in DB: ${meds.length}`);
  meds.forEach(m => console.log(`- [${m.id}] ${m.name} (${m.category}) - Qty: ${m.quantity}, Reorder: ${m.reorderLevel}`));
  await p.$disconnect();
}

run().catch(console.error);
