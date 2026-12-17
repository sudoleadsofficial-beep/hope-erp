-- ============================================================
-- HMS — PostgreSQL Views, Triggers, Stored Functions
-- Database: hope_erp_db
-- ============================================================

-- ============================================================
-- 1. AUDIT LOG TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS "AuditLog" (
  "id" SERIAL PRIMARY KEY,
  "tableName" VARCHAR(100) NOT NULL,
  "action" VARCHAR(20) NOT NULL,
  "recordId" VARCHAR(191) NULL,
  "changedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "details" TEXT NULL
);

-- ============================================================
-- 2. INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS "idx_patient_name"         ON "Patient"("name");
CREATE INDEX IF NOT EXISTS "idx_appointment_date"     ON "Appointment"("date");
CREATE INDEX IF NOT EXISTS "idx_appointment_patient"  ON "Appointment"("patientId");
CREATE INDEX IF NOT EXISTS "idx_appointment_doctor"   ON "Appointment"("doctorId");
CREATE INDEX IF NOT EXISTS "idx_invoice_patient"      ON "Invoice"("patientId");
CREATE INDEX IF NOT EXISTS "idx_invoice_status"       ON "Invoice"("status");
CREATE INDEX IF NOT EXISTS "idx_medicine_name"        ON "Medicine"("name");
CREATE INDEX IF NOT EXISTS "idx_medicine_category"    ON "Medicine"("category");
CREATE INDEX IF NOT EXISTS "idx_dispensation_patient" ON "Dispensation"("patientId");

-- ============================================================
-- 3. VIEWS
-- ============================================================

-- 3.1 Patient Summary View
CREATE OR REPLACE VIEW "vw_PatientSummary" AS
SELECT
  p.id                                    AS "PatientId",
  p.name                                  AS "PatientName",
  p.age,
  p.gender,
  p."bloodGroup",
  p.contact,
  COUNT(DISTINCT a.id)                    AS "TotalAppointments",
  COUNT(DISTINCT i.id)                    AS "TotalInvoices",
  COALESCE(SUM(i."totalCents") / 100.0, 0) AS "TotalBilledRs"
FROM "Patient" p
LEFT JOIN "Appointment" a ON a."patientId" = p.id
LEFT JOIN "Invoice"     i ON i."patientId" = p.id
GROUP BY p.id, p.name, p.age, p.gender, p."bloodGroup", p.contact;

-- 3.2 Doctor Schedule View
CREATE OR REPLACE VIEW "vw_DoctorSchedule" AS
SELECT
  d.id              AS "DoctorId",
  d.name            AS "DoctorName",
  d.specialization,
  d.qualification,
  a.id              AS "AppointmentId",
  a.date            AS "AppointmentDate",
  a.time            AS "AppointmentTime",
  a.status          AS "AppointmentStatus",
  a.type            AS "AppointmentType",
  p.name            AS "PatientName"
FROM "Doctor" d
LEFT JOIN "Appointment" a ON a."doctorId" = d.id
LEFT JOIN "Patient"     p ON p.id       = a."patientId";

-- 3.3 Pharmacy Stock View
CREATE OR REPLACE VIEW "vw_PharmacyStock" AS
SELECT
  m.id,
  m.name               AS "MedicineName",
  m.category,
  m.manufacturer,
  m.quantity           AS "CurrentStock",
  m."reorderLevel",
  m."priceCents" / 100.0 AS "PriceRs",
  m."expiryDate",
  CASE
    WHEN m.quantity = 0                 THEN 'OUT OF STOCK'
    WHEN m.quantity <= m."reorderLevel" THEN 'LOW STOCK'
    ELSE                                     'IN STOCK'
  END                  AS "StockStatus"
FROM "Medicine" m;

-- 3.4 Billing Overview View
CREATE OR REPLACE VIEW "vw_BillingOverview" AS
SELECT
  i.id                    AS "InvoiceId",
  i."invoiceNo",
  p.name                  AS "PatientName",
  i.status,
  i."subtotalCents" / 100.0 AS "SubtotalRs",
  i."discountCents" / 100.0 AS "DiscountRs",
  i."taxCents"      / 100.0 AS "TaxRs",
  i."totalCents"    / 100.0 AS "TotalRs",
  i."paymentMode",
  i."createdAt"             AS "InvoiceDate"
FROM "Invoice" i
JOIN "Patient" p ON p.id = i."patientId";

-- ============================================================
-- 4. TRIGGERS (via PL/pgSQL functions)
-- ============================================================

-- 4.1 Patient INSERT audit trigger
CREATE OR REPLACE FUNCTION fn_patient_after_insert() RETURNS trigger AS $$
BEGIN
  INSERT INTO "AuditLog" ("tableName", "action", "recordId", "changedAt", "details")
  VALUES ('Patient', 'INSERT', NEW.id, CURRENT_TIMESTAMP, 'New patient registered: ' || NEW.name);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_Patient_AfterInsert" ON "Patient";
CREATE TRIGGER "trg_Patient_AfterInsert"
AFTER INSERT ON "Patient"
FOR EACH ROW EXECUTE FUNCTION fn_patient_after_insert();

-- 4.2 Patient UPDATE audit trigger
CREATE OR REPLACE FUNCTION fn_patient_after_update() RETURNS trigger AS $$
BEGIN
  INSERT INTO "AuditLog" ("tableName", "action", "recordId", "changedAt", "details")
  VALUES ('Patient', 'UPDATE', NEW.id, CURRENT_TIMESTAMP, 'Patient record updated: ' || NEW.name);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_Patient_AfterUpdate" ON "Patient";
CREATE TRIGGER "trg_Patient_AfterUpdate"
AFTER UPDATE ON "Patient"
FOR EACH ROW EXECUTE FUNCTION fn_patient_after_update();

-- 4.3 Patient DELETE audit trigger
CREATE OR REPLACE FUNCTION fn_patient_after_delete() RETURNS trigger AS $$
BEGIN
  INSERT INTO "AuditLog" ("tableName", "action", "recordId", "changedAt", "details")
  VALUES ('Patient', 'DELETE', OLD.id, CURRENT_TIMESTAMP, 'Patient deleted: ' || OLD.name);
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_Patient_AfterDelete" ON "Patient";
CREATE TRIGGER "trg_Patient_AfterDelete"
AFTER DELETE ON "Patient"
FOR EACH ROW EXECUTE FUNCTION fn_patient_after_delete();

-- 4.4 Invoice status change audit trigger
CREATE OR REPLACE FUNCTION fn_invoice_after_update() RETURNS trigger AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO "AuditLog" ("tableName", "action", "recordId", "changedAt", "details")
    VALUES ('Invoice', 'STATUS_CHANGE', NEW.id, CURRENT_TIMESTAMP,
            'Invoice ' || NEW."invoiceNo" || ' status changed to: ' || NEW.status);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_Invoice_AfterUpdate" ON "Invoice";
CREATE TRIGGER "trg_Invoice_AfterUpdate"
AFTER UPDATE ON "Invoice"
FOR EACH ROW EXECUTE FUNCTION fn_invoice_after_update();

-- ============================================================
-- 5. STORED FUNCTIONS
-- ============================================================

-- 5.1 Low stock medicines
CREATE OR REPLACE FUNCTION "sp_GetLowStockMedicines"()
RETURNS TABLE (
  id VARCHAR(191),
  name VARCHAR(191),
  category VARCHAR(191),
  "CurrentStock" INTEGER,
  "reorderLevel" INTEGER,
  "PriceRs" NUMERIC,
  "StockStatus" TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    m.id, m.name, m.category, m.quantity AS "CurrentStock",
    m."reorderLevel", (m."priceCents" / 100.0)::NUMERIC AS "PriceRs",
    CASE
      WHEN m.quantity = 0                 THEN 'OUT OF STOCK'::TEXT
      WHEN m.quantity <= m."reorderLevel" THEN 'LOW STOCK'::TEXT
      ELSE                                     'IN STOCK'::TEXT
    END AS "StockStatus"
  FROM "Medicine" m
  WHERE m.quantity <= m."reorderLevel"
  ORDER BY m.quantity ASC;
END;
$$ LANGUAGE plpgsql;

-- 5.2 Doctor appointment stats
CREATE OR REPLACE FUNCTION "sp_GetDoctorStats"()
RETURNS TABLE (
  id VARCHAR(191),
  "DoctorName" VARCHAR(191),
  specialization VARCHAR(191),
  qualification VARCHAR(191),
  "TotalAppointments" BIGINT,
  "Completed" BIGINT,
  "Pending" BIGINT,
  "Cancelled" BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id, d.name AS "DoctorName", d.specialization, d.qualification,
    COUNT(a.id) AS "TotalAppointments",
    COUNT(CASE WHEN a.status = 'Completed' THEN 1 END) AS "Completed",
    COUNT(CASE WHEN a.status = 'Pending'   THEN 1 END) AS "Pending",
    COUNT(CASE WHEN a.status = 'Cancelled' THEN 1 END) AS "Cancelled"
  FROM "Doctor" d
  LEFT JOIN "Appointment" a ON a."doctorId" = d.id
  GROUP BY d.id, d.name, d.specialization, d.qualification
  ORDER BY "TotalAppointments" DESC;
END;
$$ LANGUAGE plpgsql;

-- 5.3 Monthly revenue breakdown
CREATE OR REPLACE FUNCTION "sp_GetMonthlyRevenue"()
RETURNS TABLE (
  "Year" DOUBLE PRECISION,
  "Month" DOUBLE PRECISION,
  "MonthName" TEXT,
  "TotalInvoices" BIGINT,
  "TotalRevenueRs" NUMERIC,
  "PaidRs" NUMERIC,
  "UnpaidRs" NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    EXTRACT(YEAR FROM i."createdAt") AS "Year",
    EXTRACT(MONTH FROM i."createdAt") AS "Month",
    TO_CHAR(i."createdAt", 'Month') AS "MonthName",
    COUNT(*) AS "TotalInvoices",
    (COALESCE(SUM(i."totalCents"), 0) / 100.0)::NUMERIC AS "TotalRevenueRs",
    (COALESCE(SUM(CASE WHEN i.status = 'PAID'   THEN i."totalCents" ELSE 0 END), 0) / 100.0)::NUMERIC AS "PaidRs",
    (COALESCE(SUM(CASE WHEN i.status = 'UNPAID' THEN i."totalCents" ELSE 0 END), 0) / 100.0)::NUMERIC AS "UnpaidRs"
  FROM "Invoice" i
  GROUP BY EXTRACT(YEAR FROM i."createdAt"), EXTRACT(MONTH FROM i."createdAt"), TO_CHAR(i."createdAt", 'Month')
  ORDER BY "Year" DESC, "Month" DESC;
END;
$$ LANGUAGE plpgsql;
