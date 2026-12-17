import { Prisma } from '@prisma/client';

export const ID_LOCK_KEYS = {
  PATIENT: 7100001,
  DOCTOR: 7100002,
  APPOINTMENT: 7100003,
  MEDICINE: 7100004,
  INVOICE: 7100005
} as const;

type SupportedTable = 'Patient' | 'Doctor' | 'Appointment' | 'Medicine' | 'Invoice';
type SupportedColumn = 'id' | 'invoiceNo';

/**
 * Generates the next sequential ID (e.g., P021, D021, APT013, M031, INV-011)
 * inside a Prisma transaction guarded by a PostgreSQL advisory lock.
 */
export async function generateNextSequentialId(
  tx: Prisma.TransactionClient,
  options: {
    table: SupportedTable;
    column?: SupportedColumn;
    prefix: string;
    padLength?: number;
    lockKey: number;
  }
): Promise<string> {
  const { table, column = 'id', prefix, padLength = 3, lockKey } = options;

  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;

  const regex = `^${prefix}[0-9]+$`;
  const rows = await tx.$queryRawUnsafe<Array<{ max_num: number | null }>>(
    `SELECT MAX(CAST(SUBSTRING("${column}" FROM ${prefix.length + 1}) AS INTEGER)) AS max_num FROM "${table}" WHERE "${column}" ~ $1`,
    regex
  );

  const nextNum = (rows[0]?.max_num ?? 0) + 1;
  return `${prefix}${String(nextNum).padStart(padLength, '0')}`;
}
