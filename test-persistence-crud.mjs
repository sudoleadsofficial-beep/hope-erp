import { PrismaClient } from './apps/api/node_modules/@prisma/client/index.js';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://postgres:pos2026@localhost:5432/hope_erp_db?schema=public'
    }
  }
});

const API_BASE = 'http://localhost:4000/api';

async function runTests() {
  console.log('===============================================================');
  console.log(' HOPE ERP — Complete PostgreSQL CRUD & Persistence Test Suite');
  console.log('===============================================================\n');

  // 1. Authenticate as Admin
  console.log('[AUTH] Logging in as Admin (admin@zmhospital.com)...');
  const loginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@zmhospital.com', password: 'Admin@12345' })
  });

  if (!loginRes.ok) {
    throw new Error(`Login failed with status ${loginRes.status}`);
  }

  const rawCookie = loginRes.headers.get('set-cookie');
  let token = null;
  if (rawCookie) {
    const match = rawCookie.match(/hms_token=([^;]+)/);
    if (match) token = match[1];
  }
  const loginData = await loginRes.json();
  if (!token && loginData.access_token) {
    token = loginData.access_token;
  }

  const authHeaders = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
  console.log(`[AUTH] Success! Logged in as ${loginData.user?.email || 'admin@zmhospital.com'}\n`);

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition, message) {
    totalTests++;
    if (condition) {
      console.log(`  ✓ [PASS] ${message}`);
      passedTests++;
    } else {
      console.error(`  ✗ [FAIL] ${message}`);
      throw new Error(`Assertion failed: ${message}`);
    }
  }

  // -------------------------------------------------------------
  // MODULE 1: PATIENTS PERSISTENCE
  // -------------------------------------------------------------
  console.log('--- TEST MODULE 1: Patients CRUD & Persistence ---');
  const testPatientId = `P_PERSIST_${Date.now()}`;
  // 1. Create Patient
  const createPatientRes = await fetch(`${API_BASE}/patients`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      id: testPatientId,
      name: 'Muhammad Farooq Test',
      age: 44,
      gender: 'Male',
      contact: '0300-1112233',
      email: `farooq.test.${Date.now()}@example.com`,
      address: 'Gulberg III, Lahore',
      disease: 'Hypertension',
      bloodGroup: 'B+',
      emergencyContact: 'Ahmad Farooq',
      emergencyPhone: '0300-2223344',
      status: 'Stable'
    })
  });
  assert(createPatientRes.ok, `POST /api/patients returns HTTP 201/200`);
  const createdPatient = await createPatientRes.json();
  const patientId = createdPatient.id;
  assert(patientId === testPatientId, `Patient ID received: ${patientId}`);

  // 2. Verify in PostgreSQL directly
  const dbPatient = await prisma.patient.findUnique({ where: { id: patientId } });
  assert(dbPatient !== null, `Patient found in PostgreSQL 'Patient' table`);
  assert(dbPatient.name === 'Muhammad Farooq Test', `PostgreSQL patient name matches`);
  assert(dbPatient.bloodGroup === 'B+', `PostgreSQL bloodGroup matches B+`);

  // 3. Retrieve via API
  const getPatientRes = await fetch(`${API_BASE}/patients?search=${encodeURIComponent('Muhammad Farooq Test')}`, { headers: authHeaders });
  assert(getPatientRes.ok, `GET /api/patients?search=... returns HTTP 200`);
  const patientSearchResults = await getPatientRes.json();
  const fetchedPatient = patientSearchResults.find((p) => p.id === patientId);
  assert(fetchedPatient && fetchedPatient.name === 'Muhammad Farooq Test', `API fetched patient name matches`);

  // 4. Update Patient
  const updatePatientRes = await fetch(`${API_BASE}/patients/${patientId}`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify({
      name: 'Muhammad Farooq Test Updated',
      age: 44,
      gender: 'Male',
      contact: '0300-1112233',
      status: 'Under Observation'
    })
  });
  assert(updatePatientRes.ok, `PUT /api/patients/${patientId} returns HTTP 200`);

  // 5. Verify update in PostgreSQL
  const dbPatientUpdated = await prisma.patient.findUnique({ where: { id: patientId } });
  assert(dbPatientUpdated.name === 'Muhammad Farooq Test Updated', `PostgreSQL name updated`);
  assert(dbPatientUpdated.status === 'Under Observation', `PostgreSQL status updated to 'Under Observation'`);

  // -------------------------------------------------------------
  // MODULE 2: VITALS PERSISTENCE
  // -------------------------------------------------------------
  console.log('\n--- TEST MODULE 2: Vitals CRUD & Persistence ---');
  const recordVitalRes = await fetch(`${API_BASE}/patients/${patientId}/vitals`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      systolic: 125,
      diastolic: 82,
      heartRate: 74,
      spo2: 99,
      temperatureC: 37.1
    })
  });
  assert(recordVitalRes.ok, `POST /api/patients/${patientId}/vitals returns HTTP 201/200`);
  const recordedVital = await recordVitalRes.json();
  assert(recordedVital.id != null, `Vital ID created: ${recordedVital.id}`);

  // Verify in PostgreSQL
  const dbVital = await prisma.vital.findUnique({ where: { id: recordedVital.id } });
  assert(dbVital !== null, `Vital found in PostgreSQL 'Vital' table`);
  assert(dbVital.systolic === 125, `PostgreSQL vital systolic matches 125`);
  assert(dbVital.patientId === patientId, `PostgreSQL vital foreign key references patientId`);

  // Retrieve via API
  const getVitalsRes = await fetch(`${API_BASE}/patients/${patientId}/vitals`, { headers: authHeaders });
  assert(getVitalsRes.ok, `GET /api/patients/${patientId}/vitals returns HTTP 200`);
  const vitalsList = await getVitalsRes.json();
  assert(vitalsList.length >= 1, `API returns vital list containing recorded vital`);

  // Clean up vital
  await prisma.vital.delete({ where: { id: recordedVital.id } });

  // -------------------------------------------------------------
  // MODULE 3: DOCTORS PERSISTENCE
  // -------------------------------------------------------------
  console.log('\n--- TEST MODULE 3: Doctors CRUD & Persistence ---');
  const testDoctorId = `DOC_PERSIST_${Date.now()}`;
  const createDoctorRes = await fetch(`${API_BASE}/doctors`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      id: testDoctorId,
      name: 'Dr. Shahbaz Sharif MD',
      age: 45,
      gender: 'Male',
      contact: '0333-4445566',
      email: `dr.shahbaz.${Date.now()}@zmhospital.com`,
      specialization: 'Pulmonology',
      qualification: 'MBBS, FCPS (Pulmonology)',
      availability: 'yes',
      consultationFee: '2500',
      licenseNumber: 'PMDC-99281-P'
    })
  });
  assert(createDoctorRes.ok, `POST /api/doctors returns HTTP 201/200`);
  const createdDoctor = await createDoctorRes.json();
  const doctorId = createdDoctor.id;
  assert(doctorId === testDoctorId, `Doctor ID received: ${doctorId}`);

  // Verify in PostgreSQL
  const dbDoctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  assert(dbDoctor !== null, `Doctor found in PostgreSQL 'Doctor' table`);
  assert(dbDoctor.specialization === 'Pulmonology', `PostgreSQL specialization matches`);

  // Update Doctor
  const updateDocRes = await fetch(`${API_BASE}/doctors/${doctorId}`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify({
      name: 'Dr. Shahbaz Sharif MD',
      age: 45,
      gender: 'Male',
      contact: '0333-4445566',
      specialization: 'Critical Care & Pulmonology',
      qualification: 'MBBS, FCPS (Pulm & Crit Care)',
      availability: 'yes',
      consultationFee: '3000'
    })
  });
  assert(updateDocRes.ok, `PUT /api/doctors/${doctorId} returns HTTP 200`);

  // Verify update in PostgreSQL
  const dbDocUpdated = await prisma.doctor.findUnique({ where: { id: doctorId } });
  assert(dbDocUpdated.specialization === 'Critical Care & Pulmonology', `PostgreSQL specialization updated`);
  assert(dbDocUpdated.consultationFee === '3000', `PostgreSQL consultation fee updated`);

  // -------------------------------------------------------------
  // MODULE 4: APPOINTMENTS PERSISTENCE
  // -------------------------------------------------------------
  console.log('\n--- TEST MODULE 4: Appointments CRUD & Persistence ---');
  const testApptId = `APT_PERSIST_${Date.now()}`;
  const createAptRes = await fetch(`${API_BASE}/appointments`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      id: testApptId,
      patientId: patientId,
      doctorId: doctorId,
      date: '2026-12-05',
      time: '11:30',
      status: 'Pending',
      type: 'In-Person',
      notes: 'Initial pulmonary evaluation'
    })
  });
  assert(createAptRes.ok, `POST /api/appointments returns HTTP 201/200`);
  const createdApt = await createAptRes.json();
  const aptId = createdApt.id;
  assert(aptId === testApptId, `Appointment ID received: ${aptId}`);

  // Verify in PostgreSQL
  const dbApt = await prisma.appointment.findUnique({ where: { id: aptId } });
  assert(dbApt !== null, `Appointment found in PostgreSQL 'Appointment' table`);
  assert(dbApt.patientId === patientId, `PostgreSQL appointment references patient`);
  assert(dbApt.doctorId === doctorId, `PostgreSQL appointment references doctor`);
  assert(dbApt.status === 'Pending', `PostgreSQL appointment status is Pending`);

  // Update Appointment Status
  const updateAptRes = await fetch(`${API_BASE}/appointments/${aptId}`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify({
      patientId: patientId,
      doctorId: doctorId,
      date: '2026-12-05',
      time: '12:00',
      status: 'Confirmed',
      type: 'In-Person',
      notes: 'Updated pulmonary evaluation'
    })
  });
  assert(updateAptRes.ok, `PUT /api/appointments/${aptId} returns HTTP 200`);

  // Verify update in PostgreSQL
  const dbAptUpdated = await prisma.appointment.findUnique({ where: { id: aptId } });
  assert(dbAptUpdated.status === 'Confirmed', `PostgreSQL appointment status updated to Confirmed`);
  assert(dbAptUpdated.time === '12:00', `PostgreSQL appointment time updated`);

  // Delete Appointment
  const deleteAptRes = await fetch(`${API_BASE}/appointments/${aptId}`, {
    method: 'DELETE',
    headers: authHeaders
  });
  assert(deleteAptRes.ok, `DELETE /api/appointments/${aptId} returns HTTP 200`);

  const dbAptDeleted = await prisma.appointment.findUnique({ where: { id: aptId } });
  assert(dbAptDeleted === null, `PostgreSQL appointment confirmed deleted`);

  // Delete test Doctor
  const deleteDocRes = await fetch(`${API_BASE}/doctors/${doctorId}`, {
    method: 'DELETE',
    headers: authHeaders
  });
  assert(deleteDocRes.ok, `DELETE /api/doctors/${doctorId} returns HTTP 200`);
  const dbDocDeleted = await prisma.doctor.findUnique({ where: { id: doctorId } });
  assert(dbDocDeleted === null, `PostgreSQL doctor confirmed deleted`);

  // -------------------------------------------------------------
  // MODULE 5: WARDS & BEDS PERSISTENCE
  // -------------------------------------------------------------
  console.log('\n--- TEST MODULE 5: Wards & Bed Occupancy Persistence ---');
  const wardsRes = await fetch(`${API_BASE}/wards`, { headers: authHeaders });
  assert(wardsRes.ok, `GET /api/wards returns HTTP 200`);
  const wards = await wardsRes.json();
  assert(wards.length > 0, `Wards list returned from database`);

  const targetWard = wards[0];
  const initialOccupancy = targetWard.occupiedBeds;
  const newOccupancy = (initialOccupancy + 1) <= targetWard.totalBeds ? initialOccupancy + 1 : initialOccupancy - 1;

  // Update occupancy
  const patchWardRes = await fetch(`${API_BASE}/wards/${targetWard.id}/occupancy`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({ occupiedBeds: newOccupancy })
  });
  assert(patchWardRes.ok, `PATCH /api/wards/${targetWard.id}/occupancy returns HTTP 200`);

  // Verify in PostgreSQL
  const dbWard = await prisma.ward.findUnique({ where: { id: targetWard.id } });
  assert(dbWard.occupiedBeds === newOccupancy, `PostgreSQL ward occupiedBeds updated to ${newOccupancy}`);

  // Restore original occupancy
  await fetch(`${API_BASE}/wards/${targetWard.id}/occupancy`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({ occupiedBeds: initialOccupancy })
  });
  const dbWardRestored = await prisma.ward.findUnique({ where: { id: targetWard.id } });
  assert(dbWardRestored.occupiedBeds === initialOccupancy, `PostgreSQL ward restored to original occupancy`);

  // -------------------------------------------------------------
  // MODULE 6: PHARMACY (MEDICINES & DISPENSATION) PERSISTENCE
  // -------------------------------------------------------------
  console.log('\n--- TEST MODULE 6: Pharmacy CRUD & Dispensation Persistence ---');
  const testMedId = `MED_PERSIST_${Date.now()}`;
  const createMedRes = await fetch(`${API_BASE}/pharmacy/medicines`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      id: testMedId,
      name: 'Azithromycin Hope 500mg',
      genericName: 'Azithromycin',
      manufacturer: 'Hope Pharma',
      category: 'Antibiotic',
      dosageForm: 'Tablet',
      strength: '500mg',
      priceCents: 12000,
      quantity: 80,
      reorderLevel: 10,
      expiryDate: '2027-08-30'
    })
  });
  assert(createMedRes.ok, `POST /api/pharmacy/medicines returns HTTP 201/200`);
  const createdMed = await createMedRes.json();
  const medId = createdMed.id;
  assert(medId === testMedId, `Medicine ID created: ${medId}`);

  // Verify in PostgreSQL
  const dbMed = await prisma.medicine.findUnique({ where: { id: medId } });
  assert(dbMed !== null, `Medicine found in PostgreSQL 'Medicine' table`);
  assert(dbMed.quantity === 80, `PostgreSQL medicine quantity is 80`);
  assert(dbMed.priceCents === 12000, `PostgreSQL priceCents is 12000 (Rs. 120)`);

  // Dispense Medicine (Business logic stock decrement + records creation)
  const dispenseRes = await fetch(`${API_BASE}/pharmacy/dispense`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      patientId: patientId,
      items: [
        {
          medicineId: medId,
          quantity: 15,
          dosage: '500mg',
          frequency: 'Once daily',
          duration: '5 days'
        }
      ]
    })
  });
  assert(dispenseRes.ok, `POST /api/pharmacy/dispense returns HTTP 201/200`);
  const dispenseResult = await dispenseRes.json();
  const dispensationId = dispenseResult.dispensation?.id || dispenseResult.id;
  assert(dispensationId != null, `Dispensation ID received: ${dispensationId}`);

  // Verify stock decremented in PostgreSQL: 80 - 15 = 65
  const dbMedAfterDispense = await prisma.medicine.findUnique({ where: { id: medId } });
  assert(dbMedAfterDispense.quantity === 65, `PostgreSQL stock correctly decremented from 80 to 65`);

  // Verify Dispensation & Item in PostgreSQL
  const dbDisp = await prisma.dispensation.findUnique({
    where: { id: dispensationId },
    include: { items: true }
  });
  assert(dbDisp !== null, `Dispensation found in PostgreSQL 'Dispensation' table`);
  assert(dbDisp.items.length === 1, `DispensationItem found with quantity 15`);
  assert(dbDisp.items[0].quantity === 15, `DispensationItem quantity matches`);

  // Clean up dispensation and its auto-created invoice
  const autoInvoiceId = dbDisp.invoiceId;
  await prisma.dispensationItem.deleteMany({ where: { dispensationId: dispensationId } });
  await prisma.dispensation.delete({ where: { id: dispensationId } });
  if (autoInvoiceId) {
    await prisma.invoiceItem.deleteMany({ where: { invoiceId: autoInvoiceId } });
    await prisma.invoice.delete({ where: { id: autoInvoiceId } });
  }

  // Delete Medicine
  const deleteMedRes = await fetch(`${API_BASE}/pharmacy/medicines/${medId}`, {
    method: 'DELETE',
    headers: authHeaders
  });
  assert(deleteMedRes.ok, `DELETE /api/pharmacy/medicines/${medId} returns HTTP 200`);
  const dbMedDeleted = await prisma.medicine.findUnique({ where: { id: medId } });
  assert(dbMedDeleted === null, `PostgreSQL medicine confirmed deleted`);

  // -------------------------------------------------------------
  // MODULE 7: BILLING (INVOICES & INVOICE ITEMS) PERSISTENCE
  // -------------------------------------------------------------
  console.log('\n--- TEST MODULE 7: Billing CRUD & Persistence ---');
  const testInvNo = `INV-PERSIST-${Date.now()}`;
  const createInvRes = await fetch(`${API_BASE}/billing`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      invoiceNo: testInvNo,
      patientId: patientId,
      status: 'UNPAID',
      discountCents: 10000,
      taxCents: 5000,
      paymentMode: 'Cash',
      items: [
        {
          description: 'Emergency Room Consultation',
          quantity: 1,
          unitPriceCents: 250000,
          sourceType: 'MANUAL'
        },
        {
          description: 'Nebulization Service',
          quantity: 2,
          unitPriceCents: 50000,
          sourceType: 'MANUAL'
        }
      ]
    })
  });
  assert(createInvRes.ok, `POST /api/billing returns HTTP 201/200`);
  const createdInv = await createInvRes.json();
  const invoiceId = createdInv.id;
  assert(invoiceId != null, `Invoice ID created: ${invoiceId}`);

  // Verify in PostgreSQL
  const dbInv = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { items: true }
  });
  assert(dbInv !== null, `Invoice found in PostgreSQL 'Invoice' table`);
  assert(dbInv.status === 'UNPAID', `PostgreSQL invoice status is UNPAID`);
  assert(dbInv.items.length === 2, `PostgreSQL invoice has 2 items`);
  // Subtotal = 250000 + 100000 = 350000 cents. Total = 350000 - 10000 + 5000 = 345000 cents
  assert(dbInv.subtotalCents === 350000, `PostgreSQL subtotalCents is 350000 (Rs. 3500)`);
  assert(dbInv.totalCents === 345000, `PostgreSQL totalCents is 345000 (Rs. 3450)`);

  // Update status to PAID
  const patchInvRes = await fetch(`${API_BASE}/billing/${invoiceId}/status`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({ status: 'PAID', paymentMode: 'Cash' })
  });
  assert(patchInvRes.ok, `PATCH /api/billing/${invoiceId}/status returns HTTP 200`);

  // Verify status in PostgreSQL
  const dbInvPaid = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  assert(dbInvPaid.status === 'PAID', `PostgreSQL invoice status updated to PAID`);

  // Clean up invoice
  await prisma.invoiceItem.deleteMany({ where: { invoiceId: invoiceId } });
  await prisma.invoice.delete({ where: { id: invoiceId } });
  const dbInvDeleted = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  assert(dbInvDeleted === null, `PostgreSQL invoice confirmed deleted`);

  // Clean up test patient
  const deletePatientRes = await fetch(`${API_BASE}/patients/${patientId}`, {
    method: 'DELETE',
    headers: authHeaders
  });
  assert(deletePatientRes.ok, `DELETE /api/patients/${patientId} returns HTTP 200`);
  const dbPatientDeleted = await prisma.patient.findUnique({ where: { id: patientId } });
  assert(dbPatientDeleted === null, `PostgreSQL patient confirmed deleted`);

  // -------------------------------------------------------------
  // MODULE 8: USERS CRUD & PERSISTENCE
  // -------------------------------------------------------------
  console.log('\n--- TEST MODULE 8: Users CRUD & Persistence ---');
  const testUserEmail = `staff.pers-${Date.now()}@hope.erp`;
  const createUserRes = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      email: testUserEmail,
      name: 'Nurse Ayesha Persistence Test',
      password: 'AyeshaPassword123!',
      role: 'STAFF',
      phone: '0345-6677889',
      department: 'ICU'
    })
  });
  assert(createUserRes.ok, `POST /api/users returns HTTP 201/200`);
  const createdUser = await createUserRes.json();
  const userId = createdUser.id;
  assert(userId != null, `User ID created: ${userId}`);

  // Verify in PostgreSQL
  const dbUser = await prisma.user.findUnique({ where: { id: userId } });
  assert(dbUser !== null, `User found in PostgreSQL 'User' table`);
  assert(dbUser.email === testUserEmail, `PostgreSQL email matches`);
  assert(dbUser.role === 'STAFF', `PostgreSQL role is STAFF`);
  assert(dbUser.passwordHash.length > 20, `Password is properly hashed`);

  // Update user
  const updateUserRes = await fetch(`${API_BASE}/users/${userId}`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify({
      name: 'Nurse Ayesha Persistence Test',
      email: testUserEmail,
      role: 'STAFF',
      department: 'Emergency & Trauma'
    })
  });
  assert(updateUserRes.ok, `PUT /api/users/${userId} returns HTTP 200`);

  // Verify update in PostgreSQL
  const dbUserUpdated = await prisma.user.findUnique({ where: { id: userId } });
  assert(dbUserUpdated.department === 'Emergency & Trauma', `PostgreSQL department updated`);

  // Delete user
  const deleteUserRes = await fetch(`${API_BASE}/users/${userId}`, {
    method: 'DELETE',
    headers: authHeaders
  });
  assert(deleteUserRes.ok, `DELETE /api/users/${userId} returns HTTP 200`);

  const dbUserDeleted = await prisma.user.findUnique({ where: { id: userId } });
  assert(dbUserDeleted === null, `PostgreSQL user confirmed deleted`);

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  console.log('\n===============================================================');
  console.log(` ALL PERSISTENCE TESTS PASSED! (${passedTests}/${totalTests} checks passed)`);
  console.log(' All modules verified writing directly to PostgreSQL and reading back.');
  console.log('===============================================================');
}

runTests()
  .catch((err) => {
    console.error('\nTest runner failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
