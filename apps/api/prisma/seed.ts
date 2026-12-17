import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

function getRelativeDate(dayOffset: number, hours = 9, minutes = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

function getDayString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function main() {
  console.log('Seeding PostgreSQL database (hope_erp_db)...');

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. APPROVED TEST USERS (All Roles & Test Accounts)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('[1/8] Seeding approved test accounts...');
  const users = [
    // Primary Preset Accounts (matched with login quick presets)
    { email: 'admin@zmhospital.com', name: 'Dr. Zeeshan Malik', pass: 'Admin@12345', role: 'ADMIN', phone: '0300-1112233', dept: 'Executive Administration', status: 'Active' },
    { email: 'dr.tariq@zmhospital.com', name: 'Dr. Muhammad Tariq', pass: 'Doctor@12345', role: 'DOCTOR', phone: '0300-2223344', dept: 'Cardiology', status: 'Active' },
    { email: 'fatima.noor@zmhospital.com', name: 'Fatima Noor', pass: 'Recep@12345', role: 'RECEPTIONIST', phone: '0321-3334455', dept: 'Front Desk', status: 'Active' },
    { email: 'bilal.ahmed@zmhospital.com', name: 'Bilal Ahmed', pass: 'Pharm@12345', role: 'PHARMACIST', phone: '0300-4445566', dept: 'Pharmacy', status: 'Active' },
    { email: 'hamza.farooq@zmhospital.com', name: 'Hamza Farooq', pass: 'Staff@12345', role: 'STAFF', phone: '0312-5556677', dept: 'Ward Operations', status: 'Active' },

    // Additional Specialist & Department Accounts
    { email: 'dr.aisha@zmhospital.com', name: 'Dr. Aisha Malik', pass: 'Doctor@12345', role: 'DOCTOR', phone: '0321-7788900', dept: 'Gynecology', status: 'Active' },
    { email: 'dr.ali@zmhospital.com', name: 'Dr. Muhammad Ali', pass: 'Doctor@12345', role: 'DOCTOR', phone: '0300-1133557', dept: 'Cardiology', status: 'Active' },
    { email: 'pharmacy@zmhospital.com', name: 'Pharmacy Desk', pass: 'Pharmacy@12345', role: 'PHARMACIST', phone: '0300-4455667', dept: 'Pharmacy', status: 'Active' },
    { email: 'reception@zmhospital.com', name: 'Reception Desk', pass: 'Reception@12345', role: 'RECEPTIONIST', phone: '0321-9988776', dept: 'Front Desk', status: 'Active' },
    { email: 'staff@zmhospital.com', name: 'General Staff', pass: 'Staff@12345', role: 'STAFF', phone: '0312-5544332', dept: 'Operations', status: 'Active' },

    // Inactive Account for testing authorization rejection
    { email: 'inactive.user@zmhospital.com', name: 'Inactive Staff Member', pass: 'Inactive@12345', role: 'STAFF', phone: '0310-9998877', dept: 'Archived', status: 'Inactive' }
  ];

  for (const u of users) {
    const passwordHash = await hash(u.pass, 12);
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        role: u.role,
        phone: u.phone,
        department: u.dept,
        status: u.status,
        passwordHash
      },
      create: {
        name: u.name,
        email: u.email,
        passwordHash,
        role: u.role,
        phone: u.phone,
        department: u.dept,
        status: u.status
      }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. PATIENTS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('[2/8] Seeding patients...');
  const patients = [
    ['P001', 'Ahmed Raza', 45, 'Male', '0301-4478123', 'ahmed.raza@gmail.com', 'Model Town, Lahore', 'Hypertension', 'B+', 'N/A', 'Rashid Raza', '0301-4478124', 'Stable'],
    ['P002', 'Ayesha Malik', 32, 'Female', '0321-7782451', 'ayesha.malik@yahoo.com', 'DHA Phase 5, Lahore', 'Migraine', 'O+', 'Penicillin', 'Hamid Malik', '0321-7782452', 'Stable'],
    ['P003', 'Bilal Hussain', 27, 'Male', '0333-5569012', 'bilal.hussain@gmail.com', 'Gulshan-e-Iqbal, Karachi', 'Asthma', 'A+', 'Dust allergy', 'Farooq Hussain', '0333-5569013', 'Under Observation'],
    ['P004', 'Fatima Noor', 54, 'Female', '0345-1129087', 'fatima.noor@hotmail.com', 'Satellite Town, Rawalpindi', 'Diabetes Type 2', 'AB+', 'N/A', 'Tariq Noor', '0345-1129088', 'Stable'],
    ['P005', 'Hassan Ali', 61, 'Male', '0300-6723419', 'hassan.ali@gmail.com', 'University Road, Peshawar', 'Cardiac follow-up', 'O-', 'Aspirin', 'Ali Hassan', '0300-6723420', 'Critical'],
    ['P006', 'Sana Tariq', 24, 'Female', '0312-2298754', 'sana.tariq@gmail.com', 'F-10, Islamabad', 'Anemia', 'A-', 'N/A', 'Zahid Tariq', '0312-2298755', 'Stable'],
    ['P007', 'Usman Qureshi', 39, 'Male', '0336-9182745', 'usman.q@hotmail.com', 'Cantt, Multan', 'Back pain', 'B-', 'N/A', 'Sohail Qureshi', '0336-9182746', 'Stable'],
    ['P008', 'Zainab Shah', 29, 'Female', '0342-7812309', 'zainab.shah@gmail.com', 'Clifton, Karachi', 'Pregnancy checkup', 'O+', 'N/A', 'Syed Asad', '0342-7812310', 'Stable'],
    ['P009', 'Imran Siddiqui', 48, 'Male', '0308-3345678', 'imran.siddiqui@yahoo.com', 'Saddar, Hyderabad', 'Gastritis', 'A+', 'Seafood allergy', 'Waleed Siddiqui', '0308-3345679', 'Stable'],
    ['P010', 'Mariam Javed', 36, 'Female', '0320-9981234', 'mariam.javed@gmail.com', 'Johar Town, Lahore', 'Thyroid disorder', 'B+', 'N/A', 'Javed Iqbal', '0320-9981235', 'Stable'],
    ['P011', 'Omar Farooq', 52, 'Male', '0315-4421987', 'omar.farooq@gmail.com', 'Bahria Town, Rawalpindi', 'Chronic kidney disease', 'AB-', 'Contrast dye', 'Salman Farooq', '0315-4421988', 'Under Observation'],
    ['P012', 'Hina Aslam', 41, 'Female', '0331-7156402', 'hina.aslam@hotmail.com', 'Nazimabad, Karachi', 'Arthritis', 'O+', 'Ibuprofen sensitivity', 'Aslam Pervez', '0331-7156403', 'Stable'],
    ['P013', 'Tahir Mehmood', 58, 'Male', '0302-8706543', 'tahir.mehmood@yahoo.com', 'Samanabad, Faisalabad', 'COPD', 'A-', 'Smoke sensitivity', 'Kashif Mehmood', '0302-8706544', 'Emergency'],
    ['P014', 'Nimra Khan', 18, 'Female', '0340-2233198', 'nimra.khan@gmail.com', 'Gulberg, Lahore', 'Tonsillitis', 'B+', 'N/A', 'Nawaz Khan', '0340-2233199', 'Stable'],
    ['P015', 'Rashid Iqbal', 66, 'Male', '0309-6420175', 'rashid.iqbal@gmail.com', 'Quetta Cantt, Quetta', 'Stroke rehabilitation', 'O-', 'N/A', 'Babar Iqbal', '0309-6420176', 'Under Observation'],
    ['P016', 'Mahnoor Sheikh', 21, 'Female', '0317-8845091', 'mahnoor.sheikh@gmail.com', 'North Nazimabad, Karachi', 'Acne treatment', 'AB+', 'N/A', 'Sheikh Tariq', '0317-8845092', 'Stable'],
    ['P017', 'Danish Akram', 34, 'Male', '0322-7198430', 'danish.akram@hotmail.com', 'Wapda Town, Lahore', 'Appendicitis review', 'A+', 'N/A', 'Akram Khan', '0322-7198431', 'Stable'],
    ['P018', 'Sadia Bibi', 47, 'Female', '0334-1802765', 'sadia.bibi@gmail.com', 'Mardan Road, Peshawar', 'Gallstones', 'B-', 'Sulfa drugs', 'Shahid Khan', '0334-1802766', 'Stable'],
    ['P019', 'Kamran Butt', 43, 'Male', '0304-5654321', 'kamran.butt@yahoo.com', 'DHA Phase 2, Islamabad', 'High cholesterol', 'O+', 'N/A', 'Adnan Butt', '0304-5654322', 'Stable'],
    ['P020', 'Laiba Ahmed', 30, 'Female', '0346-9901235', 'laiba.ahmed@gmail.com', 'People Colony, Faisalabad', 'Dengue follow-up', 'A+', 'N/A', 'Ahmed Raza', '0346-9901236', 'Stable']
  ] as const;

  for (const [id, name, age, gender, contact, email, address, disease, bloodGroup, allergies, emergencyContact, emergencyPhone, status] of patients) {
    await prisma.patient.upsert({
      where: { id },
      update: { name, age, gender, contact, email, address, disease, bloodGroup, allergies, emergencyContact, emergencyPhone, status },
      create: { id, name, age, gender, contact, email, address, disease, bloodGroup, allergies, emergencyContact, emergencyPhone, status }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. DOCTORS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('[3/8] Seeding doctors...');
  const doctors = [
    ['D001', 'Dr. Muhammad Tariq', 46, 'Male', '0300-2223344', 'dr.tariq@zmhospital.com', 'Mall Road, Lahore', 'Cardiology', 'MBBS, FCPS Cardiology', 'yes', '2500', 'PMDC-10928-P'],
    ['D002', 'Dr. Aisha Malik', 38, 'Female', '0321-7788900', 'dr.aisha@zmhospital.com', 'DHA, Lahore', 'Gynecology', 'MBBS, FCPS Gynecology', 'yes', '2200', 'PMDC-14522-P'],
    ['D003', 'Dr. Imran Khan', 42, 'Male', '0333-1256789', 'dr.imran@zmhospital.com', 'Gulberg, Lahore', 'Orthopedics', 'MBBS, FCPS Orthopedics', 'no', '2300', 'PMDC-09821-P'],
    ['D004', 'Dr. Hira Nasir', 40, 'Female', '0345-4567890', 'dr.hira@zmhospital.com', 'Saddar, Lahore', 'General Surgery', 'MBBS, MS Surgery', 'yes', '2400', 'PMDC-18273-P'],
    ['D005', 'Dr. Salman Ahmed', 46, 'Male', '0302-9876501', 'dr.salman@zmhospital.com', 'Clifton, Karachi', 'Neurology', 'MBBS, FCPS Neurology', 'yes', '3000', 'PMDC-16534-S'],
    ['D006', 'Dr. Zohra Fatima', 36, 'Female', '0311-6543209', 'dr.zohra@zmhospital.com', 'Johar Town, Lahore', 'Pediatrics', 'MBBS, FCPS Pediatrics', 'yes', '1800', 'PMDC-20918-P'],
    ['D007', 'Dr. Usama Qureshi', 44, 'Male', '0336-7012345', 'dr.usama@zmhospital.com', 'F-8, Islamabad', 'ENT', 'MBBS, FCPS ENT', 'yes', '1800', 'PMDC-11293-I'],
    ['D008', 'Dr. Sana Javed', 39, 'Female', '0342-5098712', 'dr.sana@zmhospital.com', 'Gulshan-e-Iqbal, Karachi', 'Dermatology', 'MBBS, MCPS Dermatology', 'yes', '2000', 'PMDC-17849-S'],
    ['D009', 'Dr. Farhan Siddiqui', 50, 'Male', '0308-7766554', 'dr.farhan@zmhospital.com', 'Satellite Town, Rawalpindi', 'Urology', 'MBBS, FCPS Urology', 'no', '2600', 'PMDC-08912-P'],
    ['D010', 'Dr. Maryam Saeed', 37, 'Female', '0320-1122448', 'dr.maryam@zmhospital.com', 'Cantt, Multan', 'Psychiatry', 'MBBS, FCPS Psychiatry', 'yes', '2100', 'PMDC-22910-M']
  ] as const;

  for (const [id, name, age, gender, contact, email, address, specialization, qualification, availability, consultationFee, licenseNumber] of doctors) {
    await prisma.doctor.upsert({
      where: { id },
      update: { name, age, gender, contact, email, address, specialization, qualification, availability, consultationFee, licenseNumber },
      create: { id, name, age, gender, contact, email, address, specialization, qualification, availability, consultationFee, licenseNumber }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. WARDS & BEDS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('[4/8] Seeding wards...');
  const wards = [
    ['W001', 'ICU', 12, 11],
    ['W002', 'Cardiology', 25, 21],
    ['W003', 'General Ward', 60, 46],
    ['W004', 'Pediatrics', 24, 14],
    ['W005', 'Maternity Ward', 30, 14]
  ] as const;

  for (const [id, name, totalBeds, occupiedBeds] of wards) {
    await prisma.ward.upsert({
      where: { id },
      update: { name, totalBeds, occupiedBeds },
      create: { id, name, totalBeds, occupiedBeds }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. MEDICINES (PHARMACY INVENTORY)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('[5/8] Seeding medicines catalog...');
  const medicines = [
    ['M001', 'Paracetamol 500mg', 'GSK Pakistan', 'Pain Relief', 12000, 180, 20, 'Fever and mild pain tablet', 'Tablets', 'BATCH-2026-01'],
    ['M002', 'Amoxicillin 500mg', 'Sami Pharma', 'Antibiotics', 28000, 90, 20, 'Broad-spectrum antibiotic capsule', 'Capsules', 'BATCH-2026-02'],
    ['M003', 'Ibuprofen 400mg', 'High-Q Pharma', 'Pain Relief', 18000, 110, 20, 'Anti-inflammatory pain tablet', 'Tablets', 'BATCH-2026-03'],
    ['M004', 'Cetirizine 10mg', 'Getz Pharma', 'Antihistamine', 9500, 140, 20, 'Allergy relief tablet', 'Tablets', 'BATCH-2026-04'],
    ['M005', 'Diclofenac 50mg', 'Hilton Pharma', 'Pain Relief', 15000, 75, 20, 'NSAID pain relief tablet', 'Tablets', 'BATCH-2026-05'],
    ['M006', 'Azithromycin 250mg', 'Searle', 'Antibiotics', 42000, 65, 20, 'Macrolide antibiotic tablet', 'Tablets', 'BATCH-2026-06'],
    ['M007', 'Cefixime 400mg', 'Martin Dow', 'Antibiotics', 52000, 55, 20, 'Cephalosporin antibiotic capsule', 'Capsules', 'BATCH-2026-07'],
    ['M008', 'Metformin 500mg', 'Getz Pharma', 'Diabetes', 16000, 130, 25, 'Blood sugar control tablet', 'Tablets', 'BATCH-2026-08'],
    ['M009', 'Glimepiride 2mg', 'Sami Pharma', 'Diabetes', 21000, 100, 20, 'Diabetes management tablet', 'Tablets', 'BATCH-2026-09'],
    ['M010', 'Insulin Regular 10ml', 'Lilly Pakistan', 'Diabetes', 125000, 35, 15, 'Injectable insulin vial', 'Vials', 'BATCH-2026-10'],
    ['M011', 'Amlodipine 5mg', 'CCL Pharma', 'Cardiology', 14500, 120, 20, 'Blood pressure control tablet', 'Tablets', 'BATCH-2026-11'],
    ['M012', 'Losartan 50mg', 'PharmEvo', 'Cardiology', 22000, 95, 20, 'Hypertension management tablet', 'Tablets', 'BATCH-2026-12'],
    ['M013', 'Atorvastatin 20mg', 'Getz Pharma', 'Cardiology', 30000, 85, 20, 'Cholesterol lowering tablet', 'Tablets', 'BATCH-2026-13'],
    ['M014', 'Aspirin 75mg', 'Bayer Pakistan', 'Cardiology', 8000, 160, 30, 'Antiplatelet tablet', 'Tablets', 'BATCH-2026-14'],
    ['M015', 'Omeprazole 20mg', 'OBS Pharma', 'Gastroenterology', 19000, 115, 25, 'Acidity and reflux capsule', 'Capsules', 'BATCH-2026-15'],
    ['M016', 'Salbutamol Inhaler', 'GSK Pakistan', 'Respiratory', 45000, 60, 15, 'Asthma rescue inhaler', 'Inhalers', 'BATCH-2026-16'],
    ['M017', 'ORS Sachet', 'Ferozsons', 'Emergency', 3500, 220, 50, 'Oral rehydration salts', 'Sachets', 'BATCH-2026-17'],
    ['M018', 'Normal Saline 500ml', 'Otsuka Pakistan', 'Emergency', 18000, 95, 25, 'IV fluid bottle', 'Bottles', 'BATCH-2026-18']
  ] as const;

  for (const [id, name, manufacturer, category, priceCents, quantity, reorderLevel, description, unit, batchNumber] of medicines) {
    await prisma.medicine.upsert({
      where: { id },
      update: { name, manufacturer, category, priceCents, quantity, reorderLevel, description, unit, batchNumber },
      create: { id, name, manufacturer, category, priceCents, quantity, reorderLevel, description, unit, batchNumber }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 6. APPOINTMENTS (Distributed across today, yesterday, and upcoming days)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('[6/8] Seeding appointments...');
  const today = new Date();
  const todayStr = getDayString(today);
  const yesterdayStr = getDayString(getRelativeDate(-1));
  const tomorrowStr = getDayString(getRelativeDate(1));
  const futureStr = getDayString(getRelativeDate(3));

  const appointmentsData = [
    // Today's appointments (focus day for the dashboard)
    ['APT001', 'P001', 'D001', today, '09:00', 'Confirmed', 'In-Person', 'Routine cardiology review and ECG'],
    ['APT002', 'P002', 'D005', today, '10:30', 'Confirmed', 'In-Person', 'Neurology migraine consultation'],
    ['APT003', 'P003', 'D001', today, '11:45', 'Pending',   'In-Person', 'Asthma symptom review'],
    ['APT004', 'P004', 'D002', today, '14:00', 'Confirmed', 'In-Person', 'Antenatal checkup'],
    ['APT005', 'P008', 'D008', today, '16:30', 'Confirmed', 'In-Person', 'Skin allergy follow-up'],

    // Past appointments (Completed)
    ['APT006', 'P005', 'D001', getRelativeDate(-1), '10:00', 'Completed', 'In-Person', 'Emergency cardiac triage follow-up'],
    ['APT007', 'P006', 'D004', getRelativeDate(-1), '11:30', 'Completed', 'In-Person', 'Post-surgery wound inspection'],
    ['APT008', 'P007', 'D003', getRelativeDate(-2), '15:00', 'Completed', 'In-Person', 'Orthopedic knee evaluation'],

    // Future appointments
    ['APT009', 'P009', 'D007', getRelativeDate(1),  '09:30', 'Confirmed', 'In-Person', 'ENT throat inspection'],
    ['APT010', 'P010', 'D006', getRelativeDate(1),  '11:00', 'Pending',   'In-Person', 'Pediatric vaccination follow-up'],
    ['APT011', 'P011', 'D001', getRelativeDate(2),  '10:00', 'Confirmed', 'In-Person', 'Hypertension quarterly check'],
    ['APT012', 'P012', 'D002', getRelativeDate(3),  '14:30', 'Confirmed', 'In-Person', 'Gynecological wellness check']
  ] as const;

  for (const [id, patientId, doctorId, date, time, status, type, notes] of appointmentsData) {
    await prisma.appointment.upsert({
      where: { id },
      update: { patientId, doctorId, date, time, status, type, notes },
      create: { id, patientId, doctorId, date, time, status, type, notes }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 7. INVOICES & BILLING
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('[7/8] Seeding invoices and line items...');
  const invoicesData = [
    {
      invoiceNo: 'INV-2026-001',
      patientId: 'P001',
      status: 'PAID',
      subtotalCents: 250000,
      discountCents: 0,
      taxCents: 0,
      totalCents: 250000,
      paymentMode: 'Card',
      items: [
        { description: 'Cardiology Specialist Consultation - Dr. Tariq', quantity: 1, unitPriceCents: 250000, amountCents: 250000, sourceType: 'CONSULTATION' }
      ]
    },
    {
      invoiceNo: 'INV-2026-002',
      patientId: 'P002',
      status: 'PAID',
      subtotalCents: 320000,
      discountCents: 20000,
      taxCents: 0,
      totalCents: 300000,
      paymentMode: 'Cash',
      items: [
        { description: 'Neurology Consultation - Dr. Salman', quantity: 1, unitPriceCents: 300000, amountCents: 300000, sourceType: 'CONSULTATION' },
        { description: 'Paracetamol 500mg (10 tabs)', quantity: 1, unitPriceCents: 20000, amountCents: 20000, sourceType: 'PHARMACY' }
      ]
    },
    {
      invoiceNo: 'INV-2026-003',
      patientId: 'P004',
      status: 'UNPAID',
      subtotalCents: 220000,
      discountCents: 0,
      taxCents: 0,
      totalCents: 220000,
      paymentMode: null,
      items: [
        { description: 'Gynecology Antenatal Consultation - Dr. Aisha', quantity: 1, unitPriceCents: 220000, amountCents: 220000, sourceType: 'CONSULTATION' }
      ]
    },
    {
      invoiceNo: 'INV-2026-004',
      patientId: 'P005',
      status: 'PAID',
      subtotalCents: 550000,
      discountCents: 50000,
      taxCents: 0,
      totalCents: 500000,
      paymentMode: 'Online',
      items: [
        { description: 'Cardiac Emergency Triage & ECG', quantity: 1, unitPriceCents: 450000, amountCents: 450000, sourceType: 'EMERGENCY' },
        { description: 'Normal Saline IV Infusion 500ml', quantity: 2, unitPriceCents: 50000, amountCents: 100000, sourceType: 'PHARMACY' }
      ]
    },
    {
      invoiceNo: 'INV-2026-005',
      patientId: 'P008',
      status: 'DRAFT',
      subtotalCents: 200000,
      discountCents: 0,
      taxCents: 0,
      totalCents: 200000,
      paymentMode: null,
      items: [
        { description: 'Dermatology Examination - Dr. Sana', quantity: 1, unitPriceCents: 200000, amountCents: 200000, sourceType: 'CONSULTATION' }
      ]
    }
  ];

  for (const inv of invoicesData) {
    const existing = await prisma.invoice.findUnique({ where: { invoiceNo: inv.invoiceNo } });
    let invRecord = existing;
    if (!existing) {
      invRecord = await prisma.invoice.create({
        data: {
          invoiceNo: inv.invoiceNo,
          patientId: inv.patientId,
          status: inv.status,
          subtotalCents: inv.subtotalCents,
          discountCents: inv.discountCents,
          taxCents: inv.taxCents,
          totalCents: inv.totalCents,
          paymentMode: inv.paymentMode
        }
      });
    }

    if (invRecord) {
      const itemsCount = await prisma.invoiceItem.count({ where: { invoiceId: invRecord.id } });
      if (itemsCount === 0) {
        await prisma.invoiceItem.createMany({
          data: inv.items.map((item) => ({
            invoiceId: invRecord!.id,
            description: item.description,
            quantity: item.quantity,
            unitPriceCents: item.unitPriceCents,
            amountCents: item.amountCents,
            sourceType: item.sourceType
          }))
        });
      }
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 8. DISPENSATIONS & SERIAL VITALS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('[8/8] Seeding dispensations and patient vitals...');
  const pharmacistUser = await prisma.user.findFirst({ where: { role: 'PHARMACIST' } });
  const pharmacistId = pharmacistUser?.id ?? 'PHARM-SYSTEM';

  const firstInvoice = await prisma.invoice.findUnique({ where: { invoiceNo: 'INV-2026-002' } });

  // Safe dispensation creation
  const existingDisps = await prisma.dispensation.count();
  if (existingDisps === 0) {
    const disp1 = await prisma.dispensation.create({
      data: {
        id: 'DISP001',
        patientId: 'P001',
        pharmacistId,
        invoiceId: firstInvoice?.id,
        totalCents: 36000,
        createdAt: getRelativeDate(-1, 11, 0),
        items: {
          create: [
            {
              medicineId: 'M001',
              quantity: 2,
              dosage: '1 tablet twice daily',
              frequency: 'Every 12 hours',
              duration: '5 days',
              unitPriceCents: 12000,
              lineTotalCents: 24000
            },
            {
              medicineId: 'M004',
              quantity: 1,
              dosage: '1 tablet at night',
              frequency: 'Once daily',
              duration: '7 days',
              unitPriceCents: 12000,
              lineTotalCents: 12000
            }
          ]
        }
      }
    });

    await prisma.dispensation.create({
      data: {
        id: 'DISP002',
        patientId: 'P002',
        pharmacistId,
        totalCents: 28000,
        createdAt: getRelativeDate(0, 10, 15),
        items: {
          create: [
            {
              medicineId: 'M002',
              quantity: 1,
              dosage: '1 capsule three times daily',
              frequency: 'Every 8 hours',
              duration: '7 days',
              unitPriceCents: 28000,
              lineTotalCents: 28000
            }
          ]
        }
      }
    });
  }

  // Patient vitals
  const vitalsBase = [
    ['P001', 76, 132, 84, 97, 36.7],
    ['P002', 82, 118, 76, 98, 36.9],
    ['P003', 71, 124, 80, 99, 36.6],
    ['P004', 88, 140, 90, 96, 37.2],
    ['P005', 74, 116, 74, 98, 36.8]
  ] as const;
  const readingOffsets = [0, 2, -1, 3, 1, 0];
  const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN' } });

  for (const [patientId, heartRate, systolic, diastolic, spo2, temperatureC] of vitalsBase) {
    const existing = await prisma.vital.count({ where: { patientId } });
    if (existing === 0) {
      await prisma.vital.createMany({
        data: readingOffsets.map((offset, index) => ({
          patientId,
          heartRate: heartRate + offset * 2,
          systolic: systolic + offset,
          diastolic: diastolic + Math.round(offset / 2),
          spo2,
          temperatureC: Math.round((temperatureC + offset * 0.05) * 10) / 10,
          recordedById: adminUser?.id,
          recordedAt: new Date(Date.now() - (6 - index) * 2 * 60 * 60 * 1000)
        }))
      });
    }
  }

  console.log('\n========================================');
  console.log('  Database seed completed successfully!');
  console.log('========================================\n');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
