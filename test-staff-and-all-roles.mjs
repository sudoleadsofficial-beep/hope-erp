// Comprehensive Multi-Role & Staff Audit Suite for HOPE ERP PostgreSQL Backend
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
  console.log('================================================================');
  console.log('HOPE ERP Backend & Multi-Role Authorization Audit');
  console.log('Target: ' + BASE_URL);
  console.log('================================================================\n');

  // ===========================================================================
  // SECTION 1: STAFF ACCOUNT VERIFICATION (Resolving "Forbidden resource" bugs)
  // ===========================================================================
  console.log('--- SECTION 1: Staff Account Frontend Workflow Audit ---');
  const staffLogin = await login('hamza.farooq@zmhospital.com', 'Staff@12345');
  record('Staff Login (hamza.farooq@zmhospital.com)', (staffLogin.status === 200 || staffLogin.status === 201) && !!staffLogin.token);

  const staffHeaders = { Authorization: `Bearer ${staffLogin.token}` };

  // 1. /auth/me
  const staffMe = await request('/auth/me', { headers: staffHeaders });
  record('Staff /auth/me returns profile', staffMe.status === 200 && staffMe.data.role === 'STAFF', `Role=${staffMe.data?.role}`);

  // 2. /appointments (Staff dashboard pending count + appointments view)
  const staffAppts = await request('/appointments', { headers: staffHeaders });
  record('Staff GET /appointments (Dashboard & Appointments)', staffAppts.status === 200 && Array.isArray(staffAppts.data), `Count=${staffAppts.data?.length}`);

  // 3. /patients (Staff dashboard & appointments patient lookup)
  const staffPatients = await request('/patients', { headers: staffHeaders });
  record('Staff GET /patients (Dashboard & Patient Directory)', staffPatients.status === 200 && Array.isArray(staffPatients.data) && staffPatients.data.length >= 20, `Count=${staffPatients.data?.length}`);

  // 4. /doctors (Staff dashboard doctor lookup)
  const staffDoctors = await request('/doctors', { headers: staffHeaders });
  record('Staff GET /doctors (Doctor Directory)', staffDoctors.status === 200 && Array.isArray(staffDoctors.data) && staffDoctors.data.length >= 20, `Count=${staffDoctors.data?.length}`);

  // 5. /billing (Staff dashboard revenue KPI & reports)
  const staffBilling = await request('/billing', { headers: staffHeaders });
  record('Staff GET /billing (Reports & Revenue KPIs)', staffBilling.status === 200 && Array.isArray(staffBilling.data), `Count=${staffBilling.data?.length}`);

  // 6. /wards (Staff ward bed operations)
  const staffWards = await request('/wards', { headers: staffHeaders });
  record('Staff GET /wards (Wards & Beds Workspace)', staffWards.status === 200 && Array.isArray(staffWards.data) && staffWards.data.length === 5, `Count=${staffWards.data?.length}`);

  // 7. /pharmacy/dispensations (Staff dashboard prescription spotlight)
  const staffDisps = await request('/pharmacy/dispensations', { headers: staffHeaders });
  record('Staff GET /pharmacy/dispensations (Dashboard Prescription Spotlight)', staffDisps.status === 200 && Array.isArray(staffDisps.data), `Count=${staffDisps.data?.length}`);

  // 8. /pharmacy/medicines (Staff drug catalog availability)
  const staffMeds = await request('/pharmacy/medicines', { headers: staffHeaders });
  record('Staff GET /pharmacy/medicines (Medicine Availability)', staffMeds.status === 200 && Array.isArray(staffMeds.data), `Count=${staffMeds.data?.length}`);

  // 9. /patients/P001/vitals (Staff vitals history)
  const staffVitals = await request('/patients/P001/vitals', { headers: staffHeaders });
  record('Staff GET /patients/P001/vitals (Clinical Vitals History)', staffVitals.status === 200 && Array.isArray(staffVitals.data), `Count=${staffVitals.data?.length}`);

  // 10. Staff creates an appointment
  const testStaffApptId = `APT_STAFF_${Date.now()}`;
  const staffCreateAppt = await request('/appointments', {
    method: 'POST',
    headers: staffHeaders,
    body: JSON.stringify({
      id: testStaffApptId,
      patientId: 'P001',
      doctorId: 'D001',
      date: '2026-12-25',
      time: '14:30',
      status: 'Pending',
      type: 'In-Person',
      notes: 'Staff desk booking'
    })
  });
  record('Staff POST /appointments (Create Appointment)', staffCreateAppt.status === 201 || staffCreateAppt.status === 200, `ID=${staffCreateAppt.data?.id}`);

  // 11. Staff updates/reschedules appointment
  const staffUpdateAppt = await request(`/appointments/${testStaffApptId}`, {
    method: 'PUT',
    headers: staffHeaders,
    body: JSON.stringify({
      patientId: 'P001',
      doctorId: 'D001',
      date: '2026-12-25',
      time: '15:00',
      status: 'Confirmed',
      type: 'In-Person',
      notes: 'Staff rescheduled appointment'
    })
  });
  record('Staff PUT /appointments/:id (Reschedule Appointment)', staffUpdateAppt.status === 200 && staffUpdateAppt.data?.time === '15:00');

  // 12. Staff records patient vitals
  const staffRecordVital = await request('/patients/P001/vitals', {
    method: 'POST',
    headers: staffHeaders,
    body: JSON.stringify({
      heartRate: 78,
      systolic: 122,
      diastolic: 82,
      spo2: 98,
      temperatureC: 36.8
    })
  });
  record('Staff POST /patients/P001/vitals (Record Vitals)', staffRecordVital.status === 201 || staffRecordVital.status === 200, `RecordedById=${staffRecordVital.data?.recordedById}`);

  // 13. Staff updates ward bed occupancy
  const ward1 = staffWards.data[0];
  const oldBeds = ward1.occupiedBeds;
  const staffWardUpdate = await request(`/wards/${ward1.id}/occupancy`, {
    method: 'PATCH',
    headers: staffHeaders,
    body: JSON.stringify({ occupiedBeds: Math.min(oldBeds + 1, ward1.totalBeds) })
  });
  record('Staff PATCH /wards/:id/occupancy (Bed Management)', staffWardUpdate.status === 200);

  // Restore bed count
  await request(`/wards/${ward1.id}/occupancy`, {
    method: 'PATCH',
    headers: staffHeaders,
    body: JSON.stringify({ occupiedBeds: oldBeds })
  });

  // ===========================================================================
  // SECTION 2: STAFF SECURITY RESTRICTIONS (Verifying RBAC is NOT bypassed!)
  // ===========================================================================
  console.log('\n--- SECTION 2: Staff Security Boundary Verification (Must Be Forbidden) ---');

  // Staff cannot access user administration
  const staffUsersForbidden = await request('/users', { headers: staffHeaders });
  record('Staff is FORBIDDEN from /api/users (403)', staffUsersForbidden.status === 403, `Status=${staffUsersForbidden.status}`);

  // Staff cannot dispense medicines
  const staffDispenseForbidden = await request('/pharmacy/dispense', {
    method: 'POST',
    headers: staffHeaders,
    body: JSON.stringify({
      patientId: 'P001',
      items: [{ medicineId: 'MED001', quantity: 1, dosage: '1 tab', frequency: 'Daily', duration: '3 days' }]
    })
  });
  record('Staff is FORBIDDEN from /api/pharmacy/dispense (403)', staffDispenseForbidden.status === 403, `Status=${staffDispenseForbidden.status}`);

  // Staff cannot create medicines
  const staffCreateMedForbidden = await request('/pharmacy/medicines', {
    method: 'POST',
    headers: staffHeaders,
    body: JSON.stringify({ name: 'Hacked Med', manufacturer: 'Unknown', category: 'General', priceCents: 100, quantity: 10, reorderLevel: 5 })
  });
  record('Staff is FORBIDDEN from /api/pharmacy/medicines POST (403)', staffCreateMedForbidden.status === 403, `Status=${staffCreateMedForbidden.status}`);

  // Staff cannot create invoices directly
  const staffCreateInvoiceForbidden = await request('/billing', {
    method: 'POST',
    headers: staffHeaders,
    body: JSON.stringify({ invoiceNo: 'INV-HACK', patientId: 'P001', status: 'UNPAID', discountCents: 0, taxCents: 0, items: [{ description: 'Test', quantity: 1, unitPriceCents: 100 }] })
  });
  record('Staff is FORBIDDEN from /api/billing POST (403)', staffCreateInvoiceForbidden.status === 403, `Status=${staffCreateInvoiceForbidden.status}`);

  // Staff cannot delete patients
  const staffDeletePatientForbidden = await request('/patients/P001', { method: 'DELETE', headers: staffHeaders });
  record('Staff is FORBIDDEN from /api/patients/:id DELETE (403)', staffDeletePatientForbidden.status === 403, `Status=${staffDeletePatientForbidden.status}`);

  // Staff cannot delete doctors
  const staffDeleteDoctorForbidden = await request('/doctors/D001', { method: 'DELETE', headers: staffHeaders });
  record('Staff is FORBIDDEN from /api/doctors/:id DELETE (403)', staffDeleteDoctorForbidden.status === 403, `Status=${staffDeleteDoctorForbidden.status}`);

  // Cleanup staff test appointment and vital
  const adminLogin = await login('admin@zmhospital.com', 'Admin@12345');
  const adminHeaders = { Authorization: `Bearer ${adminLogin.token}` };
  await request(`/appointments/${testStaffApptId}`, { method: 'DELETE', headers: adminHeaders });

  // ===========================================================================
  // SECTION 3: OTHER ROLES VERIFICATION (Doctor, Receptionist, Pharmacist, Admin)
  // ===========================================================================
  console.log('\n--- SECTION 3: Doctor, Receptionist, Pharmacist & Admin Audits ---');

  // DOCTOR: dr.tariq@zmhospital.com
  const docLogin = await login('dr.tariq@zmhospital.com', 'Doctor@12345');
  const docHeaders = { Authorization: `Bearer ${docLogin.token}` };
  const docReports = await request('/billing', { headers: docHeaders });
  record('Doctor can access /api/billing (for Reports view)', docReports.status === 200);

  const docUpdatePatient = await request('/patients/P001', {
    method: 'PUT',
    headers: docHeaders,
    body: JSON.stringify({
      name: 'Muhammad Tariq Khan',
      age: 45,
      gender: 'Male',
      contact: '0300-1234567',
      address: 'Gulberg III, Lahore',
      disease: 'Hypertension',
      bloodGroup: 'B+',
      status: 'Stable'
    })
  });
  record('Doctor can update patient clinical record', docUpdatePatient.status === 200 && docUpdatePatient.data?.name === 'Muhammad Tariq Khan');

  const docUsersForbidden = await request('/users', { headers: docHeaders });
  record('Doctor is FORBIDDEN from /api/users (403)', docUsersForbidden.status === 403);

  // RECEPTIONIST: fatima.noor@zmhospital.com
  const recepLogin = await login('fatima.noor@zmhospital.com', 'Recep@12345');
  const recepHeaders = { Authorization: `Bearer ${recepLogin.token}` };
  const recepDisps = await request('/pharmacy/dispensations', { headers: recepHeaders });
  record('Receptionist can view dispensations (for Discharge verification)', recepDisps.status === 200);

  const recepDispenseForbidden = await request('/pharmacy/dispense', {
    method: 'POST',
    headers: recepHeaders,
    body: JSON.stringify({ patientId: 'P001', items: [{ medicineId: 'MED001', quantity: 1, dosage: '1 tab', frequency: 'Daily', duration: '3 days' }] })
  });
  record('Receptionist is FORBIDDEN from /api/pharmacy/dispense (403)', recepDispenseForbidden.status === 403);

  // PHARMACIST: bilal.ahmed@zmhospital.com
  const pharmLogin = await login('bilal.ahmed@zmhospital.com', 'Pharm@12345');
  const pharmHeaders = { Authorization: `Bearer ${pharmLogin.token}` };
  const pharmWards = await request('/wards', { headers: pharmHeaders });
  record('Pharmacist can view /api/wards (Ward inventory delivery)', pharmWards.status === 200);

  const pharmUsersForbidden = await request('/users', { headers: pharmHeaders });
  record('Pharmacist is FORBIDDEN from /api/users (403)', pharmUsersForbidden.status === 403);

  // ADMIN: admin@zmhospital.com
  const adminUsers = await request('/users', { headers: adminHeaders });
  record('Admin has full access to /api/users', adminUsers.status === 200 && adminUsers.data.length === 11, `UsersCount=${adminUsers.data?.length}`);

  console.log('\n================================================================');
  console.log(`Audit Summary: ${results.passed} Passed, ${results.failed} Failed out of ${results.passed + results.failed} Checks`);
  console.log('================================================================');
  if (results.failed > 0) process.exit(1);
}

run().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
