const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function check() {
  const [users, patients, doctors, appointments, wards, medicines, invoices, invoiceItems, dispensations, dispensationItems, vitals] = await Promise.all([
    p.user.count(),
    p.patient.count(),
    p.doctor.count(),
    p.appointment.count(),
    p.ward.count(),
    p.medicine.count(),
    p.invoice.count(),
    p.invoiceItem.count(),
    p.dispensation.count(),
    p.dispensationItem.count(),
    p.vital.count()
  ]);

  console.log('--- PostgreSQL hope_erp_db Table Record Counts ---');
  console.log('Users:             ', users);
  console.log('Patients:          ', patients);
  console.log('Doctors:           ', doctors);
  console.log('Appointments:      ', appointments);
  console.log('Wards:             ', wards);
  console.log('Medicines:         ', medicines);
  console.log('Invoices:          ', invoices);
  console.log('InvoiceItems:      ', invoiceItems);
  console.log('Dispensations:     ', dispensations);
  console.log('DispensationItems: ', dispensationItems);
  console.log('Vitals:            ', vitals);
  console.log('--------------------------------------------------');
  await p.$disconnect();
}

check().catch(console.error);
