import type {
  Appointment,
  Dispensation,
  Doctor,
  HospitalUser,
  Invoice,
  Medicine,
  Patient,
  Vital,
  Ward
} from '@/types/hospital';

/** Helper to generate ISO date strings relative to today (0 = today, -1 = yesterday, +1 = tomorrow) */
export function getRelativeDate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export const patients: Patient[] = [
  {
    id: 'P001',
    name: 'Tariq Mehmood',
    age: 48,
    gender: 'Male',
    contact: '+92 300 2345678',
    email: 'tariq.mehmood@gmail.com',
    address: 'House 42-B, Block 5, Clifton, Karachi',
    disease: 'Hypertension & CAD',
    bloodGroup: 'B+',
    allergies: 'Penicillin',
    emergencyContact: 'Farhana Mehmood (Wife)',
    emergencyPhone: '+92 300 9871234',
    status: 'Stable'
  },
  {
    id: 'P002',
    name: 'Bushra Farooq',
    age: 34,
    gender: 'Female',
    contact: '+92 321 8765432',
    email: 'bushra.farooq@gmail.com',
    address: 'Flat 301, Al-Razi Heights, Gulshan-e-Iqbal Block 13-D, Karachi',
    disease: 'Type 2 Diabetes',
    bloodGroup: 'O+',
    allergies: 'Sulfa Drugs',
    emergencyContact: 'Farooq Ahmed (Husband)',
    emergencyPhone: '+92 321 4567890',
    status: 'Stable'
  },
  {
    id: 'P003',
    name: 'Syed Muhammad Bilal',
    age: 29,
    gender: 'Male',
    contact: '+92 333 4567890',
    email: 'sm.bilal@yahoo.com',
    address: 'Bungalow 15/C, Phase 6, DHA, Karachi',
    disease: 'Post-Op Appendectomy',
    bloodGroup: 'A+',
    allergies: 'N/A',
    emergencyContact: 'Syed Rashid Ali (Father)',
    emergencyPhone: '+92 333 1122334',
    status: 'Under Observation'
  },
  {
    id: 'P004',
    name: 'Ayesha Siddiqui',
    age: 62,
    gender: 'Female',
    contact: '+92 345 5678901',
    email: 'ayesha.siddiqui@gmail.com',
    address: '18-A, Street 4, PECHS Block 2, Karachi',
    disease: 'Coronary Artery Disease',
    bloodGroup: 'AB+',
    allergies: 'Aspirin',
    emergencyContact: 'Hamza Siddiqui (Son)',
    emergencyPhone: '+92 345 9988776',
    status: 'Stable'
  },
  {
    id: 'P005',
    name: 'Kamran Hashmi',
    age: 51,
    gender: 'Male',
    contact: '+92 312 9012345',
    email: 'kamran.hashmi@outlook.com',
    address: 'House 88, Block H, North Nazimabad, Karachi',
    disease: 'Acute Bronchitis & Asthma',
    bloodGroup: 'O-',
    allergies: 'Dust, Pollen',
    emergencyContact: 'Nadia Hashmi (Wife)',
    emergencyPhone: '+92 312 5544332',
    status: 'Stable'
  },
  {
    id: 'P006',
    name: 'Zainab Altaf',
    age: 26,
    gender: 'Female',
    contact: '+92 301 3456789',
    email: 'zainab.altaf@gmail.com',
    address: 'Flat 12, Gulberg Arcade, Bahadurabad, Karachi',
    disease: 'Antenatal Care (32 Weeks)',
    bloodGroup: 'A-',
    allergies: 'N/A',
    emergencyContact: 'Altaf Hussain (Husband)',
    emergencyPhone: '+92 301 7766554',
    status: 'Stable'
  },
  {
    id: 'P007',
    name: 'Murtaza Shah',
    age: 70,
    gender: 'Male',
    contact: '+92 300 9876543',
    email: 'murtaza.shah@gmail.com',
    address: '54-B, Sector 31-D, Korangi Creek Road, Karachi',
    disease: 'Congestive Heart Failure',
    bloodGroup: 'B-',
    allergies: 'ACE Inhibitors, Shellfish',
    emergencyContact: 'Asad Shah (Son)',
    emergencyPhone: '+92 300 1122998',
    status: 'Critical'
  },
  {
    id: 'P008',
    name: 'Samina Pervez',
    age: 41,
    gender: 'Female',
    contact: '+92 334 1234567',
    email: 'samina.pervez@gmail.com',
    address: 'Plot 14, Garden East, Karachi',
    disease: 'Chronic Kidney Disease (Stage 3)',
    bloodGroup: 'O+',
    allergies: 'Ibuprofen',
    emergencyContact: 'Pervez Akhtar (Husband)',
    emergencyPhone: '+92 334 8899001',
    status: 'Under Observation'
  },
  {
    id: 'P009',
    name: 'Rashid Minhas',
    age: 19,
    gender: 'Male',
    contact: '+92 322 7654321',
    email: 'rashid.minhas@gmail.com',
    address: 'Street 7, Malir Cantt, Karachi',
    disease: 'Right Knee Ligament Tear',
    bloodGroup: 'A+',
    allergies: 'N/A',
    emergencyContact: 'Col. (R) Minhas (Father)',
    emergencyPhone: '+92 322 3344556',
    status: 'Stable'
  },
  {
    id: 'P010',
    name: 'Hina Qureshi',
    age: 38,
    gender: 'Female',
    contact: '+92 346 2345678',
    email: 'hina.qureshi@gmail.com',
    address: 'Flat 4B, Hill View Apts, PECHS Block 6, Karachi',
    disease: 'Hypothyroidism',
    bloodGroup: 'AB-',
    allergies: 'Iodine Contrast',
    emergencyContact: 'Qasim Qureshi (Husband)',
    emergencyPhone: '+92 346 9911223',
    status: 'Discharged'
  }
];

export const doctors: Doctor[] = [
  {
    id: 'D001',
    name: 'Dr. Muhammad Tariq',
    age: 48,
    gender: 'Male',
    contact: '+92 300 8219401',
    email: 'dr.tariq@zmhospital.com',
    address: 'Suite 101, Clifton Medical Complex, Karachi',
    specialization: 'Cardiology',
    qualification: 'MBBS, FCPS (Cardiology)',
    availability: 'yes',
    consultationFee: '2500',
    licenseNumber: 'PMDC 48920-S'
  },
  {
    id: 'D002',
    name: 'Dr. Aisha Siddiqui',
    age: 44,
    gender: 'Female',
    contact: '+92 321 4455667',
    email: 'dr.aisha@zmhospital.com',
    address: 'DHA Phase 5, Karachi',
    specialization: 'Gynecology & Obstetrics',
    qualification: 'MBBS, MRCOG (UK), FCPS',
    availability: 'yes',
    consultationFee: '2000',
    licenseNumber: 'PMDC 39812-S'
  },
  {
    id: 'D003',
    name: 'Dr. Farhan Jamil',
    age: 52,
    gender: 'Male',
    contact: '+92 333 7788990',
    email: 'dr.farhan@zmhospital.com',
    address: 'Gulshan-e-Iqbal Block 6, Karachi',
    specialization: 'Orthopedics',
    qualification: 'MBBS, FRCS (Edin), FCPS (Ortho)',
    availability: 'yes',
    consultationFee: '2500',
    licenseNumber: 'PMDC 28471-S'
  },
  {
    id: 'D004',
    name: 'Dr. Sana Mirza',
    age: 39,
    gender: 'Female',
    contact: '+92 345 1122334',
    email: 'dr.sana@zmhospital.com',
    address: 'PECHS Block 2, Karachi',
    specialization: 'Neurology',
    qualification: 'MBBS, FCPS (Neurology)',
    availability: 'yes',
    consultationFee: '2200',
    licenseNumber: 'PMDC 51209-S'
  },
  {
    id: 'D005',
    name: 'Dr. Usman Aslam',
    age: 42,
    gender: 'Male',
    contact: '+92 312 6677889',
    email: 'dr.usman@zmhospital.com',
    address: 'Block B, North Nazimabad, Karachi',
    specialization: 'Pediatrics',
    qualification: 'MBBS, FCPS (Pediatrics), DCH',
    availability: 'yes',
    consultationFee: '1800',
    licenseNumber: 'PMDC 44102-S'
  },
  {
    id: 'D006',
    name: 'Dr. Huma Rizvi',
    age: 46,
    gender: 'Female',
    contact: '+92 301 9988776',
    email: 'dr.huma@zmhospital.com',
    address: 'KDA Scheme 1, Karachi',
    specialization: 'General Surgery',
    qualification: 'MBBS, FCPS (Surgery)',
    availability: 'no',
    consultationFee: '2500',
    licenseNumber: 'PMDC 37650-S'
  },
  {
    id: 'D007',
    name: 'Dr. Kamran Qureshi',
    age: 50,
    gender: 'Male',
    contact: '+92 300 5544332',
    email: 'dr.kamran@zmhospital.com',
    address: 'Bahadurabad, Karachi',
    specialization: 'Pulmonology',
    qualification: 'MBBS, MCPS, DTCD',
    availability: 'yes',
    consultationFee: '2000',
    licenseNumber: 'PMDC 32918-S'
  },
  {
    id: 'D008',
    name: 'Dr. Nida Fatima',
    age: 36,
    gender: 'Female',
    contact: '+92 334 3322110',
    email: 'dr.nida@zmhospital.com',
    address: 'Saddar, Karachi',
    specialization: 'Ophthalmology',
    qualification: 'MBBS, FCPS (Ophth)',
    availability: 'yes',
    consultationFee: '1800',
    licenseNumber: 'PMDC 58431-S'
  }
];

export const medicines: Medicine[] = [
  {
    id: 'M001',
    name: 'Panadol 500mg',
    manufacturer: 'GlaxoSmithKline Pakistan',
    category: 'Pain Relief',
    priceCents: 5000,
    quantity: 450,
    reorderLevel: 100,
    description: 'Paracetamol 500mg for fever and mild to moderate pain',
    unit: 'Pack of 20 Tabs',
    batchNumber: 'PK-GSK-411',
    expiryDate: '2027-08-30'
  },
  {
    id: 'M002',
    name: 'Augmentin 625mg',
    manufacturer: 'GlaxoSmithKline Pakistan',
    category: 'Antibiotics',
    priceCents: 38500,
    quantity: 85,
    reorderLevel: 30,
    description: 'Amoxicillin + Clavulanic Acid broad-spectrum antibiotic',
    unit: 'Pack of 10 Tabs',
    batchNumber: 'PK-GSK-892',
    expiryDate: '2027-04-15'
  },
  {
    id: 'M003',
    name: 'Risek 40mg',
    manufacturer: 'Getz Pharma',
    category: 'Antacid / PPI',
    priceCents: 34000,
    quantity: 120,
    reorderLevel: 40,
    description: 'Omeprazole capsule for gastric ulcers and acid reflux',
    unit: 'Pack of 14 Caps',
    batchNumber: 'PK-GTZ-812',
    expiryDate: '2026-12-10' // Expiring soon (<3 months)
  },
  {
    id: 'M004',
    name: 'Brufen 400mg',
    manufacturer: 'Abbott Laboratories Pakistan',
    category: 'Pain Relief',
    priceCents: 12000,
    quantity: 14,
    reorderLevel: 30, // Low stock alert!
    description: 'Ibuprofen anti-inflammatory for joint and muscular pain',
    unit: 'Pack of 30 Tabs',
    batchNumber: 'PK-ABT-331',
    expiryDate: '2027-06-20'
  },
  {
    id: 'M005',
    name: 'Glucophage 500mg',
    manufacturer: 'Martin Dow Marker',
    category: 'Antidiabetic',
    priceCents: 16500,
    quantity: 210,
    reorderLevel: 50,
    description: 'Metformin HCl for glycemic control in Type 2 Diabetes',
    unit: 'Pack of 50 Tabs',
    batchNumber: 'PK-MDM-519',
    expiryDate: '2027-11-25'
  },
  {
    id: 'M006',
    name: 'Softin 10mg',
    manufacturer: 'Ferozsons Laboratories',
    category: 'Antihistamine',
    priceCents: 14500,
    quantity: 95,
    reorderLevel: 30,
    description: 'Loratadine non-drowsy allergy and rhinitis relief',
    unit: 'Pack of 10 Tabs',
    batchNumber: 'PK-FRZ-104',
    expiryDate: '2026-12-05' // Expiring soon (<3 months)
  },
  {
    id: 'M007',
    name: 'Concor 5mg',
    manufacturer: 'Merck Private Limited',
    category: 'Cardiovascular',
    priceCents: 28000,
    quantity: 18,
    reorderLevel: 25, // Low stock alert!
    description: 'Bisoprolol Fumarate beta-blocker for hypertension and angina',
    unit: 'Pack of 14 Tabs',
    batchNumber: 'PK-MCK-774',
    expiryDate: '2027-09-18'
  },
  {
    id: 'M008',
    name: 'Entamizole DS',
    manufacturer: 'Abbott Laboratories Pakistan',
    category: 'Antiprotozoal',
    priceCents: 17500,
    quantity: 130,
    reorderLevel: 35,
    description: 'Metronidazole + Diloxanide Furoate for amoebic infections',
    unit: 'Pack of 20 Tabs',
    batchNumber: 'PK-ABT-612',
    expiryDate: '2027-03-30'
  },
  {
    id: 'M009',
    name: 'Disprin 300mg',
    manufacturer: 'Reckitt Benckiser Pakistan',
    category: 'Pain Relief',
    priceCents: 6500,
    quantity: 400,
    reorderLevel: 100,
    description: 'Soluble Aspirin for headache, fever and vascular protection',
    unit: 'Pack of 30 Tabs',
    batchNumber: 'PK-RKB-201',
    expiryDate: '2028-01-15'
  },
  {
    id: 'M010',
    name: 'Ciproxin 500mg',
    manufacturer: 'Bayer Pakistan',
    category: 'Antibiotics',
    priceCents: 42000,
    quantity: 60,
    reorderLevel: 25,
    description: 'Ciprofloxacin antibacterial for urinary and respiratory tract',
    unit: 'Pack of 10 Tabs',
    batchNumber: 'PK-BYR-902',
    expiryDate: '2026-11-28' // Expiring soon (<3 months)
  },
  {
    id: 'M011',
    name: 'Loprin 75mg',
    manufacturer: 'Highnoon Laboratories',
    category: 'Cardiovascular',
    priceCents: 8000,
    quantity: 240,
    reorderLevel: 50,
    description: 'Low-dose enteric coated Aspirin for stroke & heart protection',
    unit: 'Pack of 30 Tabs',
    batchNumber: 'PK-HNL-415',
    expiryDate: '2027-10-12'
  },
  {
    id: 'M012',
    name: 'Sancos Syrup 120ml',
    manufacturer: 'Novartis Pharma Pakistan',
    category: 'Cough & Cold',
    priceCents: 13500,
    quantity: 80,
    reorderLevel: 25,
    description: 'Antitussive soothing cough syrup for dry and allergic cough',
    unit: '120ml Bottle',
    batchNumber: 'PK-NVT-601',
    expiryDate: '2027-05-14'
  },
  {
    id: 'M013',
    name: 'Flagyl 400mg',
    manufacturer: 'Sanofi-Aventis Pakistan',
    category: 'Antibiotics',
    priceCents: 11000,
    quantity: 190,
    reorderLevel: 40,
    description: 'Metronidazole 400mg for anaerobic bacterial infections',
    unit: 'Pack of 20 Tabs',
    batchNumber: 'PK-SNF-883',
    expiryDate: '2027-07-22'
  },
  {
    id: 'M014',
    name: 'Gravinate 50mg',
    manufacturer: 'Searle Company Limited',
    category: 'Antiemetic',
    priceCents: 9500,
    quantity: 110,
    reorderLevel: 30,
    description: 'Dimenhydrinate for nausea, vomiting and motion sickness',
    unit: 'Pack of 20 Tabs',
    batchNumber: 'PK-SRL-340',
    expiryDate: '2027-02-18'
  },
  {
    id: 'M015',
    name: 'Ponstan Forte 500mg',
    manufacturer: 'Pfizer Pakistan',
    category: 'Pain Relief',
    priceCents: 18000,
    quantity: 8,
    reorderLevel: 25, // Low stock alert!
    description: 'Mefenamic Acid for acute dysmenorrhea, dental and post-op pain',
    unit: 'Pack of 20 Tabs',
    batchNumber: 'PK-PFZ-711',
    expiryDate: '2027-08-05'
  }
];

export const wards: Ward[] = [
  { id: 'W001', name: 'General Medical Ward (Male)', totalBeds: 24, occupiedBeds: 19 },
  { id: 'W002', name: 'General Medical Ward (Female)', totalBeds: 24, occupiedBeds: 17 },
  { id: 'W003', name: 'Surgical & Post-Op Ward', totalBeds: 18, occupiedBeds: 14 },
  { id: 'W004', name: 'Intensive Care Unit (ICU)', totalBeds: 10, occupiedBeds: 8 },
  { id: 'W005', name: 'Coronary Care Unit (CCU)', totalBeds: 8, occupiedBeds: 5 },
  { id: 'W006', name: 'Pediatric Care Ward', totalBeds: 16, occupiedBeds: 11 },
  { id: 'W007', name: 'Neonatal ICU (NICU)', totalBeds: 6, occupiedBeds: 4 },
  { id: 'W008', name: 'Executive Private Rooms', totalBeds: 12, occupiedBeds: 7 },
  { id: 'W009', name: 'Emergency & Trauma Unit', totalBeds: 15, occupiedBeds: 12 }
];

export const appointments: Appointment[] = [
  {
    id: 'APT001',
    patientId: 'P001',
    patientName: 'Tariq Mehmood',
    doctorId: 'D001',
    doctorName: 'Dr. Muhammad Tariq',
    date: getRelativeDate(0), // Today
    time: '09:30',
    status: 'Confirmed',
    type: 'In-Person',
    notes: 'Cardiac follow-up & Blood Pressure evaluation'
  },
  {
    id: 'APT002',
    patientId: 'P002',
    patientName: 'Bushra Farooq',
    doctorId: 'D002',
    doctorName: 'Dr. Aisha Siddiqui',
    date: getRelativeDate(0), // Today
    time: '11:00',
    status: 'Confirmed',
    type: 'In-Person',
    notes: 'Diabetes management & routine gynecology check'
  },
  {
    id: 'APT003',
    patientId: 'P003',
    patientName: 'Syed Muhammad Bilal',
    doctorId: 'D003',
    doctorName: 'Dr. Farhan Jamil',
    date: getRelativeDate(0), // Today
    time: '14:30',
    status: 'Confirmed',
    type: 'Follow-up',
    notes: 'Post-op appendectomy wound dressing check'
  },
  {
    id: 'APT004',
    patientId: 'P005',
    patientName: 'Kamran Hashmi',
    doctorId: 'D007',
    doctorName: 'Dr. Kamran Qureshi',
    date: getRelativeDate(0), // Today
    time: '16:00',
    status: 'Pending',
    type: 'Emergency',
    notes: 'Acute bronchial spasm & inhaler adjustment'
  },
  {
    id: 'APT005',
    patientId: 'P004',
    patientName: 'Ayesha Siddiqui',
    doctorId: 'D001',
    doctorName: 'Dr. Muhammad Tariq',
    date: getRelativeDate(1), // Tomorrow
    time: '10:00',
    status: 'Confirmed',
    type: 'In-Person',
    notes: 'ECG review & Coronary status evaluation'
  },
  {
    id: 'APT006',
    patientId: 'P006',
    patientName: 'Zainab Altaf',
    doctorId: 'D002',
    doctorName: 'Dr. Aisha Siddiqui',
    date: getRelativeDate(1), // Tomorrow
    time: '11:30',
    status: 'Confirmed',
    type: 'Follow-up',
    notes: 'Third-trimester ultrasound & routine screening'
  },
  {
    id: 'APT007',
    patientId: 'P009',
    patientName: 'Rashid Minhas',
    doctorId: 'D003',
    doctorName: 'Dr. Farhan Jamil',
    date: getRelativeDate(1), // Tomorrow
    time: '15:00',
    status: 'Pending',
    type: 'In-Person',
    notes: 'Knee MRI results discussion & physiotherapy roadmap'
  },
  {
    id: 'APT008',
    patientId: 'P007',
    patientName: 'Murtaza Shah',
    doctorId: 'D001',
    doctorName: 'Dr. Muhammad Tariq',
    date: getRelativeDate(-1), // Yesterday
    time: '10:30',
    status: 'Completed',
    type: 'In-Person',
    notes: 'Echocardiogram completed. Admitted to CCU for stabilization.'
  },
  {
    id: 'APT009',
    patientId: 'P008',
    patientName: 'Samina Pervez',
    doctorId: 'D006',
    doctorName: 'Dr. Huma Rizvi',
    date: getRelativeDate(-1), // Yesterday
    time: '15:00',
    status: 'Completed',
    type: 'In-Person',
    notes: 'Renal ultrasound reviewed. Conservative management initiated.'
  },
  {
    id: 'APT010',
    patientId: 'P010',
    patientName: 'Hina Qureshi',
    doctorId: 'D004',
    doctorName: 'Dr. Sana Mirza',
    date: getRelativeDate(2),
    time: '12:00',
    status: 'Confirmed',
    type: 'Follow-up',
    notes: 'Thyroid panel review and medication titrating'
  }
];

export const invoices: Invoice[] = [
  {
    id: 'INV001',
    invoiceNo: 'B26-001',
    patientId: 'P001',
    patientName: 'Tariq Mehmood',
    status: 'PAID',
    date: getRelativeDate(0),
    paymentMode: 'Cash',
    items: [
      { description: 'Consultation Fee — Dr. Muhammad Tariq (Cardiology)', quantity: 1, unitPrice: 2500, amount: 2500 },
      { description: 'Diagnostic 12-Lead ECG Test', quantity: 1, unitPrice: 1500, amount: 1500 },
      { description: 'Medicine — Concor 5mg (Bisoprolol)', quantity: 2, unitPrice: 280, amount: 560 },
      { description: 'CBC & Lipid Profile Lab Panel', quantity: 1, unitPrice: 2240, amount: 2240 }
    ],
    subtotal: 6800,
    discount: 0,
    tax: 0,
    total: 6800
  },
  {
    id: 'INV002',
    invoiceNo: 'B26-002',
    patientId: 'P002',
    patientName: 'Bushra Farooq',
    status: 'PAID',
    date: getRelativeDate(0),
    paymentMode: 'Credit Card / Visa',
    items: [
      { description: 'Consultation Fee — Dr. Aisha Siddiqui', quantity: 1, unitPrice: 2000, amount: 2000 },
      { description: 'HbA1c Glycated Hemoglobin Test', quantity: 1, unitPrice: 1800, amount: 1800 },
      { description: 'Medicine — Glucophage 500mg (2 Packs)', quantity: 2, unitPrice: 165, amount: 330 },
      { description: 'Random Blood Glucose Rapid Strip', quantity: 1, unitPrice: 370, amount: 370 }
    ],
    subtotal: 4500,
    discount: 0,
    tax: 0,
    total: 4500
  },
  {
    id: 'INV003',
    invoiceNo: 'B26-003',
    patientId: 'P003',
    patientName: 'Syed Muhammad Bilal',
    status: 'UNPAID',
    date: getRelativeDate(-1),
    paymentMode: 'Pending Insurance Claim',
    items: [
      { description: 'Surgical Daycare & Appendectomy Recovery Charge', quantity: 1, unitPrice: 12000, amount: 12000 },
      { description: 'Consultation & Dressing — Dr. Farhan Jamil', quantity: 1, unitPrice: 2500, amount: 2500 },
      { description: 'Medicine — Augmentin 625mg', quantity: 2, unitPrice: 385, amount: 770 },
      { description: 'Sterile Surgical Dressing Kit', quantity: 1, unitPrice: 730, amount: 730 }
    ],
    subtotal: 16000,
    discount: 0,
    tax: 0,
    total: 16000
  },
  {
    id: 'INV004',
    invoiceNo: 'B26-004',
    patientId: 'P004',
    patientName: 'Ayesha Siddiqui',
    status: 'UNPAID',
    date: getRelativeDate(-2),
    paymentMode: 'Cash',
    items: [
      { description: 'Color Doppler Echocardiography Test', quantity: 1, unitPrice: 5000, amount: 5000 },
      { description: 'Senior Cardiology Consultation', quantity: 1, unitPrice: 2500, amount: 2500 },
      { description: 'Medicine — Loprin 75mg', quantity: 2, unitPrice: 80, amount: 160 },
      { description: 'Serum Electrolyte Panel', quantity: 1, unitPrice: 1340, amount: 1340 }
    ],
    subtotal: 9000,
    discount: 0,
    tax: 0,
    total: 9000
  },
  {
    id: 'INV005',
    invoiceNo: 'B26-005',
    patientId: 'P005',
    patientName: 'Kamran Hashmi',
    status: 'DRAFT',
    date: getRelativeDate(0),
    paymentMode: 'Cash',
    items: [
      { description: 'Digital Chest X-Ray (PA View)', quantity: 1, unitPrice: 1800, amount: 1800 },
      { description: 'Pulmonology Consultation Fee', quantity: 1, unitPrice: 2000, amount: 2000 },
      { description: 'Nebulization & Oxygen Support (OPD)', quantity: 1, unitPrice: 1200, amount: 1200 }
    ],
    subtotal: 5000,
    discount: 0,
    tax: 0,
    total: 5000
  },
  {
    id: 'INV006',
    invoiceNo: 'B26-006',
    patientId: 'P007',
    patientName: 'Murtaza Shah',
    status: 'PAID',
    date: getRelativeDate(-3),
    paymentMode: 'Bank Transfer / Pay Order',
    items: [
      { description: 'CCU Bed Charges (2 Days Acute Care)', quantity: 2, unitPrice: 12000, amount: 24000 },
      { description: 'Emergency Cardiac Defibrillator Standby', quantity: 1, unitPrice: 5000, amount: 5000 },
      { description: 'IV Infusions & Emergency Medications', quantity: 1, unitPrice: 6500, amount: 6500 },
      { description: 'Specialist Rounds — Dr. Muhammad Tariq', quantity: 2, unitPrice: 2500, amount: 5000 }
    ],
    subtotal: 40500,
    discount: 2500,
    tax: 0,
    total: 38000
  }
];

export const hospitalUsers: HospitalUser[] = [
  {
    id: 'U001',
    name: 'Dr. Zeeshan Malik',
    email: 'admin@zmhospital.com',
    role: 'Admin',
    phone: '+92 300 1234567',
    department: 'Hospital Administration',
    joinDate: '2024-01-01',
    status: 'Active'
  },
  {
    id: 'D001',
    name: 'Dr. Muhammad Tariq',
    email: 'dr.tariq@zmhospital.com',
    role: 'Doctor',
    phone: '+92 300 8219401',
    department: 'Cardiology',
    joinDate: '2024-02-15',
    status: 'Active'
  },
  {
    id: 'D002',
    name: 'Dr. Aisha Siddiqui',
    email: 'dr.aisha@zmhospital.com',
    role: 'Doctor',
    phone: '+92 321 4455667',
    department: 'Gynecology & Obstetrics',
    joinDate: '2024-03-01',
    status: 'Active'
  },
  {
    id: 'U004',
    name: 'Fatima Noor',
    email: 'fatima.noor@zmhospital.com',
    role: 'Receptionist',
    phone: '+92 320 9876543',
    department: 'OPD Reception & Registration',
    joinDate: '2024-04-10',
    status: 'Active'
  },
  {
    id: 'U005',
    name: 'Bilal Ahmed',
    email: 'bilal.ahmed@zmhospital.com',
    role: 'Pharmacist',
    phone: '+92 333 1122334',
    department: 'Main Hospital Pharmacy',
    joinDate: '2024-04-15',
    status: 'Active'
  },
  {
    id: 'U006',
    name: 'Hamza Farooq',
    email: 'hamza.farooq@zmhospital.com',
    role: 'Staff',
    phone: '+92 345 7766554',
    department: 'Nursing & Ward Operations',
    joinDate: '2024-05-01',
    status: 'Active'
  }
];

export const vitals: Vital[] = [
  {
    id: 'V001',
    patientId: 'P001',
    heartRate: 74,
    systolic: 128,
    diastolic: 84,
    spo2: 98,
    temperatureC: 36.8,
    recordedAt: `${getRelativeDate(0)}T08:00:00Z`
  },
  {
    id: 'V002',
    patientId: 'P001',
    heartRate: 78,
    systolic: 132,
    diastolic: 86,
    spo2: 97,
    temperatureC: 36.9,
    recordedAt: `${getRelativeDate(0)}T09:00:00Z`
  },
  {
    id: 'V003',
    patientId: 'P001',
    heartRate: 72,
    systolic: 124,
    diastolic: 82,
    spo2: 99,
    temperatureC: 36.7,
    recordedAt: `${getRelativeDate(0)}T10:00:00Z`
  },
  {
    id: 'V004',
    patientId: 'P001',
    heartRate: 76,
    systolic: 126,
    diastolic: 83,
    spo2: 98,
    temperatureC: 36.8,
    recordedAt: `${getRelativeDate(0)}T11:00:00Z`
  },
  {
    id: 'V005',
    patientId: 'P001',
    heartRate: 71,
    systolic: 122,
    diastolic: 80,
    spo2: 99,
    temperatureC: 36.6,
    recordedAt: `${getRelativeDate(0)}T12:00:00Z`
  },
  {
    id: 'V006',
    patientId: 'P001',
    heartRate: 75,
    systolic: 125,
    diastolic: 82,
    spo2: 98,
    temperatureC: 36.7,
    recordedAt: `${getRelativeDate(0)}T13:00:00Z`
  },
  {
    id: 'V007',
    patientId: 'P001',
    heartRate: 73,
    systolic: 124,
    diastolic: 81,
    spo2: 99,
    temperatureC: 36.8,
    recordedAt: `${getRelativeDate(0)}T14:00:00Z`
  },
  {
    id: 'V008',
    patientId: 'P001',
    heartRate: 72,
    systolic: 120,
    diastolic: 80,
    spo2: 98,
    temperatureC: 36.7,
    recordedAt: `${getRelativeDate(0)}T15:00:00Z`
  }
];

export const dispensations: Dispensation[] = [
  {
    id: 'DSP001',
    patientId: 'P001',
    createdAt: `${getRelativeDate(0)}T09:45:00Z`,
    items: [
      {
        id: 'DSPI001',
        quantity: 2,
        dosage: '5mg',
        frequency: 'Once Daily (Morning)',
        duration: '30 Days',
        medicine: { id: 'M007', name: 'Concor 5mg (Bisoprolol)', unit: 'Pack of 14 Tabs' }
      },
      {
        id: 'DSPI002',
        quantity: 1,
        dosage: '75mg',
        frequency: 'Once Daily (After Lunch)',
        duration: '30 Days',
        medicine: { id: 'M011', name: 'Loprin 75mg', unit: 'Pack of 30 Tabs' }
      }
    ]
  },
  {
    id: 'DSP002',
    patientId: 'P002',
    createdAt: `${getRelativeDate(0)}T11:20:00Z`,
    items: [
      {
        id: 'DSPI003',
        quantity: 2,
        dosage: '500mg',
        frequency: 'Twice Daily (With Meals)',
        duration: '30 Days',
        medicine: { id: 'M005', name: 'Glucophage 500mg (Metformin)', unit: 'Pack of 50 Tabs' }
      }
    ]
  }
];
