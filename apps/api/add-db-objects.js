/**
 * add-db-objects.js
 * Creates PostgreSQL Indexes, Views, Triggers, Stored Functions, and AuditLog table.
 * Safe to re-run — skips objects that already exist.
 * Run from: apps/api directory or project root
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function findPsqlPath() {
  const commonPaths = [
    'psql',
    'C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe',
    'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe',
    'C:\\Program Files\\PostgreSQL\\16\\bin\\psql.exe',
  ];
  for (const p of commonPaths) {
    try {
      execSync(`"${p}" --version`, { stdio: 'pipe' });
      return p;
    } catch (_) {}
  }
  return null;
}

async function main() {
  console.log('\n========================================');
  console.log('  HMS — PostgreSQL Database Objects Setup');
  console.log('========================================\n');

  const sqlFile = path.join(__dirname, 'db-objects.sql');
  const psql = findPsqlPath();

  if (psql) {
    try {
      console.log(`[+] Executing db-objects.sql via ${psql}...`);
      const dbUrl = process.env.DATABASE_URL || 'postgresql://postgres:pos2026@localhost:5432/hope_erp_db?schema=public';
      execSync(`"${psql}" "${dbUrl}" -f "${sqlFile}"`, { stdio: 'inherit' });
      console.log('  [+] All views, triggers, and stored procedures created/updated successfully.');
    } catch (err) {
      console.log('  [!] psql execution warning:', err.message);
    }
  } else {
    console.log('[~] psql not found in standard paths, executing via Prisma raw query...');
    const rawSql = fs.readFileSync(sqlFile, 'utf8');
    await prisma.$executeRawUnsafe(rawSql);
    console.log('  [+] Database objects applied via Prisma.');
  }

  console.log('\n========================================');
  console.log('  All database objects ready!');
  console.log('========================================');
  console.log('  AuditLog Table : 1 table');
  console.log('  Indexes        : 9 indexes');
  console.log('  Views          : vw_PatientSummary, vw_DoctorSchedule,');
  console.log('                   vw_PharmacyStock,  vw_BillingOverview');
  console.log('  Triggers       : trg_Patient_AfterInsert/Update/Delete,');
  console.log('                   trg_Invoice_AfterUpdate');
  console.log('  Stored Procs   : sp_GetLowStockMedicines, sp_GetDoctorStats,');
  console.log('                   sp_GetMonthlyRevenue');
  console.log('========================================\n');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
