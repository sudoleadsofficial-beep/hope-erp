const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function clean() {
  const vitals = await p.vital.deleteMany({ where: { patientId: { startsWith: 'PTEST' } } });
  const dispItems = await p.dispensationItem.deleteMany({ where: { dispensation: { patientId: { startsWith: 'PTEST' } } } });
  const disps = await p.dispensation.deleteMany({ where: { patientId: { startsWith: 'PTEST' } } });
  const invItems = await p.invoiceItem.deleteMany({ where: { invoice: { patientId: { startsWith: 'PTEST' } } } });
  const invs = await p.invoice.deleteMany({ where: { patientId: { startsWith: 'PTEST' } } });
  const appts = await p.appointment.deleteMany({ where: { patientId: { startsWith: 'PTEST' } } });
  const pts = await p.patient.deleteMany({ where: { id: { startsWith: 'PTEST' } } });
  console.log('Cleanup result:', {
    vitals: vitals.count,
    invItems: invItems.count,
    invs: invs.count,
    dispItems: dispItems.count,
    disps: disps.count,
    appts: appts.count,
    patients: pts.count
  });
  await p.$disconnect();
}

clean().catch(console.error);
