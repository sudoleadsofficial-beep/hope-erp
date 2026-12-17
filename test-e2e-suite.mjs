// E2E Test Suite for HOPE ERP PostgreSQL Backend
const BASE_URL = 'http://localhost:4000/api';

const results = {
  passed: 0,
  failed: 0,
  tests: []
};

function record(name, success, message = '') {
  if (success) {
    results.passed++;
    results.tests.push({ name, status: 'PASS', message });
    console.log(`[PASS] ${name}${message ? ' - ' + message : ''}`);
  } else {
    results.failed++;
    results.tests.push({ name, status: 'FAIL', message });
    console.error(`[FAIL] ${name} - ${message}`);
  }
}

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(url, { ...options, headers });
  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    data = await res.text();
  }
  const setCookie = res.headers.get('set-cookie');
  let token = null;
  if (setCookie) {
    const match = setCookie.match(/hms_token=([^;]+)/);
    if (match) token = match[1];
  }
  return { status: res.status, headers: res.headers, data, token };
}

async function login(email, password) {
  const res = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  return res;
}

async function run() {
  console.log('====================================================');
  console.log('HOPE ERP PostgreSQL Backend E2E Validation Suite');
  console.log('Target: ' + BASE_URL);
  console.log('====================================================\n');

  // 1. Health check
  try {
    const health = await request('/health');
    record('Health endpoint returns OK', health.status === 200 && health.data.status === 'ok', `status=${health.data?.status}`);
  } catch (err) {
    record('Health endpoint reachable', false, err.message);
  }

  // 2. Authentication: Role-Based Logins
  let adminToken, doctorToken, recepToken, pharmToken, staffToken;

  const roles = [
    { role: 'ADMIN', email: 'admin@zmhospital.com', pass: 'Admin@12345' },
    { role: 'DOCTOR', email: 'dr.tariq@zmhospital.com', pass: 'Doctor@12345' },
    { role: 'RECEPTIONIST', email: 'fatima.noor@zmhospital.com', pass: 'Recep@12345' },
    { role: 'PHARMACIST', email: 'bilal.ahmed@zmhospital.com', pass: 'Pharm@12345' },
    { role: 'STAFF', email: 'hamza.farooq@zmhospital.com', pass: 'Staff@12345' }
  ];

  for (const r of roles) {
    const res = await login(r.email, r.pass);
    const ok = res.status === 201 || res.status === 200;
    const hasUser = res.data?.user?.role === r.role;
    record(`Login as ${r.role} (${r.email})`, ok && hasUser && !!res.token, `Role=${res.data?.user?.role}`);
    if (r.role === 'ADMIN') adminToken = res.token;
    if (r.role === 'DOCTOR') doctorToken = res.token;
    if (r.role === 'RECEPTIONIST') recepToken = res.token;
    if (r.role === 'PHARMACIST') pharmToken = res.token;
    if (r.role === 'STAFF') staffToken = res.token;
  }

  // Inactive User Rejection
  const inactiveRes = await login('inactive.user@zmhospital.com', 'Inactive@12345');
  record('Inactive user rejected at login', inactiveRes.status === 401, `Status=${inactiveRes.status}`);

  // Invalid password rejection
  const invalidPass = await login('admin@zmhospital.com', 'WrongPassword!999');
  record('Invalid credentials rejected', invalidPass.status === 401, `Status=${invalidPass.status}`);

  // 3. RBAC Guards Verification
  const adminHeaders = { Authorization: `Bearer ${adminToken}` };
  const doctorHeaders = { Authorization: `Bearer ${doctorToken}` };
  const recepHeaders = { Authorization: `Bearer ${recepToken}` };
  const pharmHeaders = { Authorization: `Bearer ${pharmToken}` };
  const staffHeaders = { Authorization: `Bearer ${staffToken}` };

  // Users endpoint (ADMIN only)
  const usersAdmin = await request('/users', { headers: adminHeaders });
  record('Admin can access /api/users', usersAdmin.status === 200 && Array.isArray(usersAdmin.data), `Count=${usersAdmin.data?.length}`);

  const usersDoctor = await request('/users', { headers: doctorHeaders });
  record('Doctor is forbidden from /api/users (403)', usersDoctor.status === 403, `Status=${usersDoctor.status}`);

  const usersStaff = await request('/users', { headers: staffHeaders });
  record('Staff is forbidden from /api/users (403)', usersStaff.status === 403, `Status=${usersStaff.status}`);

  // Pharmacy dispense (ADMIN and PHARMACIST only)
  const dispenseRecep = await request('/pharmacy/dispense', {
    method: 'POST',
    headers: recepHeaders,
    body: JSON.stringify({
      patientId: 'P001',
      items: [{ medicineId: 'MED001', quantity: 1, dosage: '1 tab', frequency: 'Daily', duration: '3 days' }]
    })
  });
  record('Receptionist is forbidden from /api/pharmacy/dispense (403)', dispenseRecep.status === 403, `Status=${dispenseRecep.status}`);

  // 4. Password Change Flow
  const pwBad = await request('/auth/change-password', {
    method: 'POST',
    headers: staffHeaders,
    body: JSON.stringify({ currentPassword: 'WrongOldPassword', newPassword: 'NewStaff@999' })
  });
  record('Password change with invalid current password fails (400)', pwBad.status === 400, `Status=${pwBad.status}`);

  const pwGood = await request('/auth/change-password', {
    method: 'POST',
    headers: staffHeaders,
    body: JSON.stringify({ currentPassword: 'Staff@12345', newPassword: 'NewStaff@12345' })
  });
  record('Password change with valid credentials succeeds', (pwGood.status === 200 || pwGood.status === 201) && pwGood.data?.success, `Success=${pwGood.data?.success}`);

  // Verify login with new password
  const loginNewPw = await login('hamza.farooq@zmhospital.com', 'NewStaff@12345');
  record('Login with new changed password succeeds', (loginNewPw.status === 200 || loginNewPw.status === 201) && !!loginNewPw.token);

  // Change back to original password for idempotence
  const newStaffHeaders = { Authorization: `Bearer ${loginNewPw.token}` };
  await request('/auth/change-password', {
    method: 'POST',
    headers: newStaffHeaders,
    body: JSON.stringify({ currentPassword: 'NewStaff@12345', newPassword: 'Staff@12345' })
  });
  const revertCheck = await login('hamza.farooq@zmhospital.com', 'Staff@12345');
  record('Reverted staff password successfully', (revertCheck.status === 200 || revertCheck.status === 201));

  // 5. Patients Module CRUD & Insensitive Search
  const patientsList = await request('/patients', { headers: recepHeaders });
  record('List patients returns seeded records', patientsList.status === 200 && patientsList.data.length >= 20, `Count=${patientsList.data?.length}`);

  const searchRes = await request('/patients?search=ahmed', { headers: recepHeaders });
  record('Patient case-insensitive search works', searchRes.status === 200 && searchRes.data.length > 0, `Matches=${searchRes.data?.length}`);

  const testPatientId = `PTEST_${Date.now()}`;
  const createPatientRes = await request('/patients', {
    method: 'POST',
    headers: recepHeaders,
    body: JSON.stringify({
      id: testPatientId,
      name: 'Muhammad Test Bilal',
      age: 38,
      gender: 'Male',
      contact: '0300-9998877',
      email: 'muhammad.bilal.test@gmail.com',
      address: 'Gulberg III, Lahore',
      disease: 'Routine Checkup',
      bloodGroup: 'B+',
      emergencyContact: 'Ayesha Bilal',
      emergencyPhone: '0300-8887766',
      status: 'Stable'
    })
  });
  record('Create new patient in PostgreSQL', createPatientRes.status === 201 || createPatientRes.status === 200, `ID=${createPatientRes.data?.id}`);

  const updatePatientRes = await request(`/patients/${testPatientId}`, {
    method: 'PUT',
    headers: recepHeaders,
    body: JSON.stringify({
      name: 'Muhammad Test Bilal Updated',
      age: 39,
      gender: 'Male',
      contact: '0300-9998877',
      address: 'DHA Phase 5, Lahore',
      disease: 'Hypertension Stage 1',
      status: 'Under Observation'
    })
  });
  record('Update patient record in PostgreSQL', updatePatientRes.status === 200 && updatePatientRes.data?.status === 'Under Observation');

  // 6. Doctors Module
  const doctorsList = await request('/doctors', { headers: doctorHeaders });
  record('List doctors returns seeded records', doctorsList.status === 200 && doctorsList.data.length >= 20, `Count=${doctorsList.data?.length}`);

  // 7. Appointments Module & Conflict Validation
  const apptsList = await request('/appointments', { headers: recepHeaders });
  record('List appointments with patient and doctor relations', apptsList.status === 200 && apptsList.data.length >= 10, `Count=${apptsList.data?.length}`);

  const firstAppt = apptsList.data[0];
  const apptDateIso = firstAppt.date.split('T')[0];

  // Double-booking check: try to schedule an appointment with the same doctor at the same date and time
  const conflictAppt = await request('/appointments', {
    method: 'POST',
    headers: recepHeaders,
    body: JSON.stringify({
      doctorId: firstAppt.doctorId,
      patientId: testPatientId,
      date: apptDateIso,
      time: firstAppt.time,
      status: 'Confirmed',
      type: 'In-Person'
    })
  });
  record('Appointment double-booking rejected with 409 Conflict', conflictAppt.status === 409, `ConflictMessage=${conflictAppt.data?.message}`);

  // Valid appointment in open future slot
  const testApptId = `APTTEST_${Date.now()}`;
  const validAppt = await request('/appointments', {
    method: 'POST',
    headers: recepHeaders,
    body: JSON.stringify({
      id: testApptId,
      doctorId: firstAppt.doctorId,
      patientId: testPatientId,
      date: '2026-12-31',
      time: '18:45',
      status: 'Confirmed',
      type: 'In-Person',
      notes: 'Post-migration E2E verification test'
    })
  });
  record('Create appointment succeeds with relations', (validAppt.status === 201 || validAppt.status === 200) && validAppt.data?.patient?.id === testPatientId);

  // 8. Pharmacy Module: Medicines list, search & dispensation
  const medList = await request('/pharmacy/medicines', { headers: pharmHeaders });
  record('List medicines returns seeded inventory', medList.status === 200 && medList.data.length >= 30, `Count=${medList.data?.length}`);

  const medSearch = await request('/pharmacy/medicines?search=paracetamol', { headers: pharmHeaders });
  record('Search medicines returns matching items', medSearch.status === 200 && medSearch.data.length > 0);

  const targetMed = medList.data.find(m => m.quantity >= 10);
  const initialStock = targetMed.quantity;
  const dispenseRes = await request('/pharmacy/dispense', {
    method: 'POST',
    headers: pharmHeaders,
    body: JSON.stringify({
      patientId: testPatientId,
      items: [{
        medicineId: targetMed.id,
        quantity: 2,
        dosage: '500mg',
        frequency: 'TDS (8-hourly)',
        duration: '5 days'
      }]
    })
  });
  record('Pharmacy dispense creates dispensation record', (dispenseRes.status === 201 || dispenseRes.status === 200) && (dispenseRes.data?.id || dispenseRes.data?.dispensation?.id || dispenseRes.data?.patientId === testPatientId), `ID=${dispenseRes.data?.id || dispenseRes.data?.dispensation?.id}`);

  // Verify stock decremented by 2
  const medCheck = await request('/pharmacy/medicines', { headers: pharmHeaders });
  const updatedMed = medCheck.data.find(m => m.id === targetMed.id);
  record('Medicine inventory decremented accurately in PostgreSQL', updatedMed.quantity === initialStock - 2, `Initial=${initialStock}, New=${updatedMed.quantity}`);

  // 9. Billing Module: Create invoice, calculate totals, mark paid
  const invoicesList = await request('/billing', { headers: recepHeaders });
  record('List invoices returns billing history', invoicesList.status === 200 && invoicesList.data.length >= 10, `Count=${invoicesList.data?.length}`);

  const testInvNo = `INV-TEST-${Date.now()}`;
  const testInvoice = await request('/billing', {
    method: 'POST',
    headers: recepHeaders,
    body: JSON.stringify({
      invoiceNo: testInvNo,
      patientId: testPatientId,
      discountCents: 5000, // Rs 50
      taxCents: 10000,      // Rs 100
      status: 'UNPAID',
      paymentMode: 'Cash',
      items: [
        { description: 'Specialist Consultation', quantity: 1, unitPriceCents: 200000, sourceType: 'MANUAL' }, // Rs 2000
        { description: 'CBC Diagnostic Test', quantity: 1, unitPriceCents: 150000, sourceType: 'MANUAL' }       // Rs 1500
      ]
    })
  });
  const createdInv = testInvoice.data;
  const expectedTotal = (200000 + 150000) - 5000 + 10000; // 355000
  record('Create invoice with calculated totals & items', (testInvoice.status === 201 || testInvoice.status === 200) && createdInv.totalCents === expectedTotal, `TotalCents=${createdInv?.totalCents}`);

  const markPaid = await request(`/billing/${createdInv.id}/status`, {
    method: 'PATCH',
    headers: recepHeaders,
    body: JSON.stringify({ status: 'PAID', paymentMode: 'Cash' })
  });
  record('Mark invoice as PAID', markPaid.status === 200 && markPaid.data?.status === 'PAID');

  // 10. Wards Module: Occupancy check and update
  const wardsList = await request('/wards', { headers: staffHeaders });
  record('List wards returns 5 hospital wards', wardsList.status === 200 && wardsList.data.length === 5, `Count=${wardsList.data?.length}`);

  const wardA = wardsList.data[0];
  const oldOccupancy = wardA.occupiedBeds;
  const newOccupancy = Math.min(oldOccupancy + 1, wardA.totalBeds);

  const wardUpdate = await request(`/wards/${wardA.id}/occupancy`, {
    method: 'PATCH',
    headers: staffHeaders,
    body: JSON.stringify({ occupiedBeds: newOccupancy })
  });
  record('Update ward bed occupancy', wardUpdate.status === 200 && wardUpdate.data?.occupiedBeds === newOccupancy);

  // Overflow ward check (occupied > total)
  const wardOverflow = await request(`/wards/${wardA.id}/occupancy`, {
    method: 'PATCH',
    headers: staffHeaders,
    body: JSON.stringify({ occupiedBeds: wardA.totalBeds + 50 })
  });
  record('Ward bed overflow rejected with 400 Bad Request', wardOverflow.status === 400);

  // Restore ward occupancy
  await request(`/wards/${wardA.id}/occupancy`, {
    method: 'PATCH',
    headers: staffHeaders,
    body: JSON.stringify({ occupiedBeds: oldOccupancy })
  });

  // 11. Vitals Module
  const createVital = await request(`/patients/${testPatientId}/vitals`, {
    method: 'POST',
    headers: doctorHeaders,
    body: JSON.stringify({
      heartRate: 72,
      systolic: 120,
      diastolic: 80,
      spo2: 99,
      temperatureC: 37.0
    })
  });
  record('Record patient vitals by doctor/staff', (createVital.status === 201 || createVital.status === 200) && createVital.data?.systolic === 120, `HeartRate=${createVital.data?.heartRate}`);

  const vitalsList = await request(`/patients/${testPatientId}/vitals`, { headers: doctorHeaders });
  record('Retrieve patient vitals history', vitalsList.status === 200 && vitalsList.data.length >= 1, `Count=${vitalsList.data?.length}`);

  // 12. Cleanup created test records
  if (testApptId) {
    await request(`/appointments/${testApptId}`, { method: 'DELETE', headers: adminHeaders });
  }
  if (createdInv?.id) {
    await request(`/billing/${createdInv.id}`, { method: 'DELETE', headers: adminHeaders });
  }

  console.log('\n====================================================');
  console.log(`E2E Test Summary: ${results.passed} Passed, ${results.failed} Failed out of ${results.passed + results.failed} Tests`);
  console.log('====================================================');
  if (results.failed > 0) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
