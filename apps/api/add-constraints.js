/**
 * HMS — Add PostgreSQL CHECK Constraints
 * Safe to re-run — drops and recreates constraints cleanly.
 * Run from: apps/api or project root
 */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const CONSTRAINTS = [
  // ── User ──────────────────────────────────────────────────────────
  ['chk_user_role',   '"User"',
    `"role" IN ('ADMIN','DOCTOR','RECEPTIONIST','PHARMACIST','STAFF')`],
  ['chk_user_status', '"User"',
    `"status" IN ('Active','Inactive','Suspended')`],

  // ── Patient ───────────────────────────────────────────────────────
  ['chk_patient_age',    '"Patient"', `"age" >= 0 AND "age" <= 150`],
  ['chk_patient_gender', '"Patient"',
    `"gender" IN ('Male','Female','Other')`],

  // ── Doctor ────────────────────────────────────────────────────────
  ['chk_doctor_age',          '"Doctor"', `"age" >= 18 AND "age" <= 100`],
  ['chk_doctor_gender',       '"Doctor"',
    `"gender" IN ('Male','Female','Other')`],
  ['chk_doctor_availability', '"Doctor"',
    `"availability" IN ('yes','no')`],

  // ── Appointment ───────────────────────────────────────────────────
  ['chk_appt_status', '"Appointment"',
    `"status" IN ('Pending','Confirmed','Completed','Cancelled')`],
  ['chk_appt_type',   '"Appointment"',
    `"type" IN ('In-Person','Follow-up','Emergency')`],

  // ── Medicine ──────────────────────────────────────────────────────
  ['chk_medicine_price',    '"Medicine"', `"priceCents"   >= 0`],
  ['chk_medicine_qty',      '"Medicine"', `"quantity"     >= 0`],
  ['chk_medicine_reorder',  '"Medicine"', `"reorderLevel" >= 0`],

  // ── Invoice ───────────────────────────────────────────────────────
  ['chk_invoice_status',   '"Invoice"',
    `"status" IN ('DRAFT','UNPAID','PAID','CANCELLED')`],
  ['chk_invoice_subtotal', '"Invoice"', `"subtotalCents" >= 0`],
  ['chk_invoice_discount', '"Invoice"', `"discountCents" >= 0`],
  ['chk_invoice_tax',      '"Invoice"', `"taxCents"      >= 0`],
  ['chk_invoice_total',    '"Invoice"', `"totalCents"    >= 0`],
  ['chk_invoice_pay_mode', '"Invoice"',
    `"paymentMode" IS NULL OR "paymentMode" IN ('Cash','Card','Online','Bank Transfer','Insurance')`],

  // ── InvoiceItem ───────────────────────────────────────────────────
  ['chk_invitem_qty]',       '"InvoiceItem"', `"quantity"       >  0`],
  ['chk_invitem_unitprice', '"InvoiceItem"', `"unitPriceCents" >= 0`],
  ['chk_invitem_amount',    '"InvoiceItem"', `"amountCents"    >= 0`],

  // ── Dispensation ──────────────────────────────────────────────────
  ['chk_disp_total', '"Dispensation"', `"totalCents" >= 0`],

  // ── DispensationItem ──────────────────────────────────────────────
  ['chk_dispitem_qty',       '"DispensationItem"', `"quantity"       >  0`],
  ['chk_dispitem_unitprice', '"DispensationItem"', `"unitPriceCents" >= 0`],
  ['chk_dispitem_linetotal', '"DispensationItem"', `"lineTotalCents" >= 0`],
];

async function main() {
  console.log(`Applying ${CONSTRAINTS.length} CHECK constraints to PostgreSQL...\n`);
  let applied = 0, failed = 0;

  for (const [name, table, check] of CONSTRAINTS) {
    const cleanName = name.replace(/\[|\]/g, '');
    try {
      await prisma.$executeRawUnsafe(
        `ALTER TABLE ${table} DROP CONSTRAINT IF EXISTS "${cleanName}";`
      );
      await prisma.$executeRawUnsafe(
        `ALTER TABLE ${table} ADD CONSTRAINT "${cleanName}" CHECK (${check});`
      );
      console.log(`  + ${cleanName}`);
      applied++;
    } catch (err) {
      console.log(`  ! ${cleanName} (error: ${err.message})`);
      failed++;
    }
  }

  console.log(`\nDone — ${applied} applied, ${failed} failed.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
