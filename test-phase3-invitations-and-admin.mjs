import { createHash } from 'crypto';
import { spawn } from 'child_process';
import net from 'net';
import { PrismaClient } from './apps/api/node_modules/@prisma/client/index.js';

const DATABASE_URL = 'postgresql://postgres:pos2026@localhost:5432/hope_erp_db?schema=public';
const prisma = new PrismaClient({
  datasources: { db: { url: DATABASE_URL } }
});

/**
 * Lightweight local loopback SMTP server used ONLY inside this test script
 * to test real nodemailer SMTP delivery without needing external SMTP credentials.
 */
function startLocalSmtpCaptureServer() {
  const capturedEmails = [];

  const server = net.createServer((socket) => {
    let buffer = '';
    let inData = false;
    let dataBuffer = '';
    let envelopeFrom = '';
    let envelopeTo = [];
    let authLoginStep = 0;

    const send = (line) => socket.write(`${line}\r\n`);
    send('220 localhost ESMTP HopeTestSMTP');

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');

      while (true) {
        if (inData) {
          const endIdx = buffer.indexOf('\r\n.\r\n');
          if (endIdx === -1) break;
          dataBuffer += buffer.slice(0, endIdx);
          buffer = buffer.slice(endIdx + 5);
          inData = false;
          capturedEmails.push({
            from: envelopeFrom,
            to: [...envelopeTo],
            raw: dataBuffer
          });
          dataBuffer = '';
          envelopeFrom = '';
          envelopeTo = [];
          send('250 2.0.0 OK message captured');
          continue;
        }

        const nlIdx = buffer.indexOf('\r\n');
        if (nlIdx === -1) break;
        const line = buffer.slice(0, nlIdx);
        buffer = buffer.slice(nlIdx + 2);

        if (authLoginStep === 1) {
          authLoginStep = 2;
          send('334 UGFzc3dvcmQ6');
          continue;
        }
        if (authLoginStep === 2) {
          authLoginStep = 0;
          send('235 2.7.0 Authentication successful');
          continue;
        }

        const upper = line.toUpperCase();
        if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
          send('250-localhost');
          send('250-AUTH PLAIN LOGIN');
          send('250 OK');
        } else if (upper.startsWith('AUTH PLAIN')) {
          send('235 2.7.0 Authentication successful');
        } else if (upper.startsWith('AUTH LOGIN')) {
          authLoginStep = 1;
          send('334 VXNlcm5hbWU6');
        } else if (upper.startsWith('MAIL FROM:')) {
          envelopeFrom = line.slice(10).trim();
          send('250 2.1.0 OK');
        } else if (upper.startsWith('RCPT TO:')) {
          envelopeTo.push(line.slice(8).trim());
          send('250 2.1.5 OK');
        } else if (upper === 'DATA') {
          inData = true;
          dataBuffer = '';
          send('354 Start mail input; end with <CRLF>.<CRLF>');
        } else if (upper === 'RSET') {
          envelopeFrom = '';
          envelopeTo = [];
          send('250 OK');
        } else if (upper === 'NOOP') {
          send('250 OK');
        } else if (upper === 'QUIT') {
          send('221 Bye');
          socket.end();
        } else {
          send('250 OK');
        }
      }
    });
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        port: address.port,
        capturedEmails,
        close: () => new Promise((res) => server.close(() => res()))
      });
    });
  });
}

function decodeQuotedPrintable(input) {
  return input
    .replace(/=\r?\n/g, '')
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function extractTokenFromEmail(rawEmail) {
  const decoded = decodeQuotedPrintable(rawEmail);
  const match = decoded.match(/\/accept-invite\?token=([a-fA-F0-9]{64})/);
  return match ? match[1] : null;
}

async function waitForHealth(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`API on port ${port} did not become healthy within ${timeoutMs}ms`);
}

function spawnApiServer(port, extraEnv = {}) {
  const logs = [];
  const env = {
    ...process.env,
    DATABASE_URL,
    JWT_SECRET: 'hope-erp-local-secret-jwt-key-2026-auth-token-secure',
    WEB_ORIGIN: 'http://localhost:3000',
    FRONTEND_URL: 'http://localhost:3000',
    API_PORT: String(port),
    ...extraEnv
  };

  // Explicitly clear SMTP vars if set to undefined
  for (const [k, v] of Object.entries(extraEnv)) {
    if (v === undefined) delete env[k];
  }

  const child = spawn(process.execPath, ['apps/api/dist/src/main.js'], {
    cwd: process.cwd(),
    env,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  child.stdout.on('data', (d) => logs.push(d.toString('utf8')));
  child.stderr.on('data', (d) => logs.push(d.toString('utf8')));

  return {
    child,
    getLogs: () => logs.join(''),
    stop: async () => {
      if (!child.killed) {
        child.kill('SIGTERM');
        await new Promise((r) => setTimeout(r, 400));
        if (!child.killed) child.kill('SIGKILL');
      }
    }
  };
}

async function apiRequest(port, path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(`http://127.0.0.1:${port}/api${path}`, { ...options, headers });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.text();
  let token = null;
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) {
    const m = setCookie.match(/hms_token=([^;]+)/);
    if (m) token = m[1];
  }
  return { status: res.status, data, token };
}

async function login(port, email, password) {
  return apiRequest(port, '/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
}

let passed = 0;
let failed = 0;

function check(label, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`  [PASS] ${label}${detail ? ' — ' + detail : ''}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${label}${detail ? ' — ' + detail : ''}`);
  }
}

async function run() {
  console.log('======================================================================');
  console.log(' HOPE ERP — Phase 3 Security, Invitation & Last-Admin Protection Suite');
  console.log('======================================================================\n');

  const testEmails = [
    'invite.doctor.p3@zmhospital.com',
    'invite.resend.p3@zmhospital.com',
    'invite.expired.p3@zmhospital.com',
    'invite.nosmtp.p3@zmhospital.com',
    'invite.admin2.p3@zmhospital.com'
  ];

  // Clean up any leftover test data from interrupted previous runs
  await prisma.userInvitation.deleteMany({ where: { email: { in: testEmails } } });
  await prisma.user.deleteMany({ where: { email: { in: testEmails } } });

  const allRawTokens = [];
  let apiNoSmtp = null;
  let apiWithSmtp = null;
  let smtpServer = null;

  try {
    // -----------------------------------------------------------------------
    // PART 1: Missing SMTP Config Fails Safely & Clearly
    // -----------------------------------------------------------------------
    console.log('--- PART 1: Missing SMTP Configuration Safety ---');
    const PORT_NO_SMTP = 4111;
    apiNoSmtp = spawnApiServer(PORT_NO_SMTP, {
      SMTP_HOST: undefined,
      SMTP_PORT: undefined,
      SMTP_USER: undefined,
      SMTP_PASS: undefined,
      SMTP_FROM: undefined
    });
    await waitForHealth(PORT_NO_SMTP);

    const noSmtpAdminLogin = await login(PORT_NO_SMTP, 'admin@zmhospital.com', 'Admin@12345');
    const noSmtpAdminHeaders = { Authorization: `Bearer ${noSmtpAdminLogin.token}` };

    const missingSmtpRes = await apiRequest(PORT_NO_SMTP, '/invitations', {
      method: 'POST',
      headers: noSmtpAdminHeaders,
      body: JSON.stringify({
        name: 'No Smtp Test',
        email: 'invite.nosmtp.p3@zmhospital.com',
        role: 'STAFF'
      })
    });
    check(
      'Missing SMTP config fails safely with 503 Service Unavailable',
      missingSmtpRes.status === 503 && String(missingSmtpRes.data?.message || '').includes('SMTP_HOST'),
      `Status=${missingSmtpRes.status}`
    );
    const danglingInvite = await prisma.userInvitation.findFirst({
      where: { email: 'invite.nosmtp.p3@zmhospital.com' }
    });
    check('No dangling invitation persisted when SMTP is unconfigured', danglingInvite === null);

    await apiNoSmtp.stop();
    apiNoSmtp = null;

    // -----------------------------------------------------------------------
    // Start local loopback SMTP server + API configured to use it
    // -----------------------------------------------------------------------
    smtpServer = await startLocalSmtpCaptureServer();
    const PORT_SMTP = 4112;
    apiWithSmtp = spawnApiServer(PORT_SMTP, {
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: String(smtpServer.port),
      SMTP_SECURE: 'false',
      SMTP_USER: 'hope-test-user',
      SMTP_PASS: 'hope-test-pass',
      SMTP_FROM: 'HOPE ERP <no-reply@hope-local.test>',
      FRONTEND_URL: 'http://localhost:3000'
    });
    await waitForHealth(PORT_SMTP);

    // Log in all 5 roles
    const adminLogin = await login(PORT_SMTP, 'admin@zmhospital.com', 'Admin@12345');
    const doctorLogin = await login(PORT_SMTP, 'dr.tariq@zmhospital.com', 'Doctor@12345');
    const recepLogin = await login(PORT_SMTP, 'fatima.noor@zmhospital.com', 'Recep@12345');
    const pharmLogin = await login(PORT_SMTP, 'bilal.ahmed@zmhospital.com', 'Pharm@12345');
    const staffLogin = await login(PORT_SMTP, 'hamza.farooq@zmhospital.com', 'Staff@12345');

    const adminHeaders = { Authorization: `Bearer ${adminLogin.token}` };
    const doctorHeaders = { Authorization: `Bearer ${doctorLogin.token}` };
    const recepHeaders = { Authorization: `Bearer ${recepLogin.token}` };
    const pharmHeaders = { Authorization: `Bearer ${pharmLogin.token}` };
    const staffHeaders = { Authorization: `Bearer ${staffLogin.token}` };

    // -----------------------------------------------------------------------
    // PART 2: Authorization Checks
    // -----------------------------------------------------------------------
    console.log('\n--- PART 2: Authorization & Direct Creation Replacement ---');

    // Direct password-based creation disabled
    const directCreateRes = await apiRequest(PORT_SMTP, '/users', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ name: 'Bypass User', email: 'bypass@zmhospital.com', role: 'STAFF', password: 'Password123' })
    });
    check('Direct POST /api/users disabled with 410 Gone', directCreateRes.status === 410, `Status=${directCreateRes.status}`);

    // Unauthenticated rejected (401)
    const unauthList = await apiRequest(PORT_SMTP, '/invitations');
    const unauthCreate = await apiRequest(PORT_SMTP, '/invitations', { method: 'POST', body: JSON.stringify({}) });
    const unauthResend = await apiRequest(PORT_SMTP, '/invitations/fakeid/resend', { method: 'POST' });
    const unauthRevoke = await apiRequest(PORT_SMTP, '/invitations/fakeid/revoke', { method: 'POST' });
    check('Unauthenticated GET /api/invitations rejected (401)', unauthList.status === 401);
    check('Unauthenticated POST /api/invitations rejected (401)', unauthCreate.status === 401);
    check('Unauthenticated POST /api/invitations/:id/resend rejected (401)', unauthResend.status === 401);
    check('Unauthenticated POST /api/invitations/:id/revoke rejected (401)', unauthRevoke.status === 401);

    // Non-admin roles rejected (403)
    for (const [roleName, hdrs] of [
      ['DOCTOR', doctorHeaders],
      ['RECEPTIONIST', recepHeaders],
      ['PHARMACIST', pharmHeaders],
      ['STAFF', staffHeaders]
    ]) {
      const rList = await apiRequest(PORT_SMTP, '/invitations', { headers: hdrs });
      const rCreate = await apiRequest(PORT_SMTP, '/invitations', {
        method: 'POST',
        headers: hdrs,
        body: JSON.stringify({ name: 'Test User', email: 'unauth@zmhospital.com', role: 'STAFF' })
      });
      const rResend = await apiRequest(PORT_SMTP, '/invitations/fakeid/resend', { method: 'POST', headers: hdrs });
      const rRevoke = await apiRequest(PORT_SMTP, '/invitations/fakeid/revoke', { method: 'POST', headers: hdrs });
      check(
        `${roleName} forbidden from all invitation management endpoints (403)`,
        rList.status === 403 && rCreate.status === 403 && rResend.status === 403 && rRevoke.status === 403
      );
    }

    // Invalid role rejected
    const badRoleRes = await apiRequest(PORT_SMTP, '/invitations', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ name: 'Bad Role', email: 'badrole@zmhospital.com', role: 'SUPERADMIN' })
    });
    check('Invalid role rejected by DTO whitelist (400)', badRoleRes.status === 400);

    // Existing user email rejected
    const existingEmailRes = await apiRequest(PORT_SMTP, '/invitations', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ name: 'Dup User', email: 'dr.tariq@zmhospital.com', role: 'DOCTOR' })
    });
    check('Inviting an already registered user email rejected (409)', existingEmailRes.status === 409);

    // -----------------------------------------------------------------------
    // PART 3: Invitation Creation, Hashing, Security & Valid Acceptance
    // -----------------------------------------------------------------------
    console.log('\n--- PART 3: Invitation Security, Token Hashing & Valid Acceptance ---');

    const createInvRes = await apiRequest(PORT_SMTP, '/invitations', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Dr. Sanaullah Khan',
        email: 'invite.doctor.p3@zmhospital.com',
        role: 'DOCTOR',
        phone: '0300-7778899',
        department: 'Neurology'
      })
    });
    check('Admin creates invitation successfully (201)', createInvRes.status === 201);
    const inv1 = createInvRes.data;
    check('API response does NOT contain token or tokenHash', !('token' in inv1) && !('tokenHash' in inv1));

    // Check captured email
    check('SMTP captured invitation email', smtpServer.capturedEmails.length === 1);
    const email1 = smtpServer.capturedEmails[0];
    const decodedEmail1 = decodeQuotedPrintable(email1.raw);
    check(
      'Invitation email uses configured FRONTEND_URL',
      decodedEmail1.includes('http://localhost:3000/accept-invite?token=')
    );
    const token1 = extractTokenFromEmail(email1.raw);
    check('Extracted 64-char hex cryptographic token from email', !!token1 && token1.length === 64);
    allRawTokens.push(token1);

    // Check PostgreSQL storage
    const dbInv1 = await prisma.userInvitation.findUnique({ where: { id: inv1.id } });
    const expectedHash1 = createHash('sha256').update(token1).digest('hex');
    check('Database stores SHA-256 tokenHash, NOT plaintext token', dbInv1.tokenHash === expectedHash1 && dbInv1.tokenHash !== token1);
    check('Database tracks inviting Admin', dbInv1.invitedById === adminLogin.data.user.id);
    const hoursUntilExpiry = (dbInv1.expiresAt.getTime() - dbInv1.createdAt.getTime()) / (1000 * 60 * 60);
    check('Invitation expires in 48 hours', Math.abs(hoursUntilExpiry - 48) < 0.05, `${hoursUntilExpiry.toFixed(2)}h`);

    const userBeforeAccept = await prisma.user.findUnique({ where: { email: 'invite.doctor.p3@zmhospital.com' } });
    check('User account does NOT exist prior to invitation acceptance', userBeforeAccept === null);

    // Duplicate active invitation rejected
    const dupInvRes = await apiRequest(PORT_SMTP, '/invitations', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Dr. Sanaullah Khan',
        email: 'invite.doctor.p3@zmhospital.com',
        role: 'DOCTOR'
      })
    });
    check('Duplicate active invitation for same email rejected (409)', dupInvRes.status === 409);

    // Admin list invitations does not leak tokenHash
    const listInvRes = await apiRequest(PORT_SMTP, '/invitations', { headers: adminHeaders });
    check(
      'GET /api/invitations returns invitation without token/tokenHash',
      listInvRes.status === 200 &&
        listInvRes.data.some((i) => i.id === inv1.id) &&
        listInvRes.data.every((i) => !('tokenHash' in i) && !('token' in i))
    );

    // Public verify endpoint (no auth)
    const verifyValidRes = await apiRequest(PORT_SMTP, '/invitations/verify', {
      method: 'POST',
      body: JSON.stringify({ token: token1 })
    });
    check(
      'Public POST /api/invitations/verify succeeds without auth',
      verifyValidRes.status === 200 &&
        verifyValidRes.data?.valid === true &&
        verifyValidRes.data?.status === 'PENDING' &&
        verifyValidRes.data?.invitation?.email === 'invite.doctor.p3@zmhospital.com'
    );

    // Invalid token verification & acceptance
    const invalidToken = 'a'.repeat(64);
    const verifyBadRes = await apiRequest(PORT_SMTP, '/invitations/verify', {
      method: 'POST',
      body: JSON.stringify({ token: invalidToken })
    });
    check('Invalid token verify returns valid=false, status=INVALID', verifyBadRes.status === 200 && verifyBadRes.data?.valid === false && verifyBadRes.data?.status === 'INVALID');

    const acceptBadRes = await apiRequest(PORT_SMTP, '/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token: invalidToken, password: 'StrongPassword123', confirmPassword: 'StrongPassword123' })
    });
    check('Invalid token accept rejected (400)', acceptBadRes.status === 400);

    // Password policy & mismatch validation on accept
    const weakPwRes = await apiRequest(PORT_SMTP, '/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token: token1, password: 'weak', confirmPassword: 'weak' })
    });
    check('Weak password rejected on accept (400)', weakPwRes.status === 400);

    const noDigitPwRes = await apiRequest(PORT_SMTP, '/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token: token1, password: 'NoNumberPassword', confirmPassword: 'NoNumberPassword' })
    });
    check('Password missing digit rejected on accept (400)', noDigitPwRes.status === 400);

    const mismatchPwRes = await apiRequest(PORT_SMTP, '/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token: token1, password: 'ValidPassword123', confirmPassword: 'DifferentPassword123' })
    });
    check('Mismatched confirmPassword rejected on accept (400)', mismatchPwRes.status === 400);

    // Valid acceptance (no auth required)
    const acceptOkRes = await apiRequest(PORT_SMTP, '/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({
        token: token1,
        password: 'NewDoctor@2026',
        confirmPassword: 'NewDoctor@2026'
      })
    });
    check('Valid invitation acceptance succeeds without auth (200)', acceptOkRes.status === 200 && acceptOkRes.data?.success === true);

    // Verify DB user created & bcrypt hashed & invitation marked ACCEPTED
    const newUser = await prisma.user.findUnique({ where: { email: 'invite.doctor.p3@zmhospital.com' } });
    const dbInv1After = await prisma.userInvitation.findUnique({ where: { id: inv1.id } });
    check(
      'Accepted user created in PostgreSQL with bcrypt hash & Active status',
      newUser !== null &&
        newUser.status === 'Active' &&
        newUser.role === 'DOCTOR' &&
        newUser.passwordHash.startsWith('$2')
    );
    check(
      'Invitation marked ACCEPTED with acceptedAt and linked userId',
      dbInv1After.status === 'ACCEPTED' && dbInv1After.acceptedAt !== null && dbInv1After.userId === newUser.id
    );

    // New user can log in immediately
    const newUserLogin = await login(PORT_SMTP, 'invite.doctor.p3@zmhospital.com', 'NewDoctor@2026');
    check('Newly activated user can immediately log in', (newUserLogin.status === 200 || newUserLogin.status === 201) && !!newUserLogin.token);

    // Reused token rejection
    const reuseVerify = await apiRequest(PORT_SMTP, '/invitations/verify', {
      method: 'POST',
      body: JSON.stringify({ token: token1 })
    });
    check('Reused token verify reports status=ACCEPTED, valid=false', reuseVerify.data?.valid === false && reuseVerify.data?.status === 'ACCEPTED');

    const reuseAccept = await apiRequest(PORT_SMTP, '/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token: token1, password: 'AnotherPassword123', confirmPassword: 'AnotherPassword123' })
    });
    check('Reused token accept rejected (400)', reuseAccept.status === 400);

    // -----------------------------------------------------------------------
    // PART 4: Resend (Old Token Invalidated) & Revoke
    // -----------------------------------------------------------------------
    console.log('\n--- PART 4: Invitation Resend & Revocation ---');

    const inv2Create = await apiRequest(PORT_SMTP, '/invitations', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Bilal Resend Test',
        email: 'invite.resend.p3@zmhospital.com',
        role: 'STAFF',
        department: 'ER'
      })
    });
    check('Created second invitation for resend/revoke test', inv2Create.status === 201);
    const token2Old = extractTokenFromEmail(smtpServer.capturedEmails[smtpServer.capturedEmails.length - 1].raw);
    allRawTokens.push(token2Old);

    // Resend invitation
    const inv2Resend = await apiRequest(PORT_SMTP, `/invitations/${inv2Create.data.id}/resend`, {
      method: 'POST',
      headers: adminHeaders
    });
    check('Admin resends invitation successfully (200)', inv2Resend.status === 200 && !('token' in inv2Resend.data) && !('tokenHash' in inv2Resend.data));
    const token2New = extractTokenFromEmail(smtpServer.capturedEmails[smtpServer.capturedEmails.length - 1].raw);
    allRawTokens.push(token2New);
    check('Resend generated a brand new token', !!token2New && token2New !== token2Old);

    // Old token invalidated immediately
    const oldTokenAccept = await apiRequest(PORT_SMTP, '/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token: token2Old, password: 'StrongPassword123', confirmPassword: 'StrongPassword123' })
    });
    check('Old token rejected after resend (400)', oldTokenAccept.status === 400);

    // New token is valid before revocation
    const newTokenVerify = await apiRequest(PORT_SMTP, '/invitations/verify', {
      method: 'POST',
      body: JSON.stringify({ token: token2New })
    });
    check('New resent token is valid', newTokenVerify.data?.valid === true);

    // Revoke invitation
    const revokeRes = await apiRequest(PORT_SMTP, `/invitations/${inv2Create.data.id}/revoke`, {
      method: 'POST',
      headers: adminHeaders
    });
    check('Admin revokes invitation successfully (200)', revokeRes.status === 200 && revokeRes.data?.status === 'REVOKED' && !!revokeRes.data?.revokedAt);

    // Revoked token rejected
    const revokedVerify = await apiRequest(PORT_SMTP, '/invitations/verify', {
      method: 'POST',
      body: JSON.stringify({ token: token2New })
    });
    check('Revoked token verify reports status=REVOKED, valid=false', revokedVerify.data?.valid === false && revokedVerify.data?.status === 'REVOKED');

    const revokedAccept = await apiRequest(PORT_SMTP, '/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token: token2New, password: 'StrongPassword123', confirmPassword: 'StrongPassword123' })
    });
    check('Revoked token accept rejected (400)', revokedAccept.status === 400);

    // Cannot resend revoked invitation
    const resendRevoked = await apiRequest(PORT_SMTP, `/invitations/${inv2Create.data.id}/resend`, {
      method: 'POST',
      headers: adminHeaders
    });
    check('Resending a revoked invitation rejected (400)', resendRevoked.status === 400);

    // -----------------------------------------------------------------------
    // PART 5: Expired Invitation Rejection & Resend Recovery
    // -----------------------------------------------------------------------
    console.log('\n--- PART 5: Expired Invitation Rejection ---');

    const inv3Create = await apiRequest(PORT_SMTP, '/invitations', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Expired Invite Test',
        email: 'invite.expired.p3@zmhospital.com',
        role: 'RECEPTIONIST'
      })
    });
    const token3Old = extractTokenFromEmail(smtpServer.capturedEmails[smtpServer.capturedEmails.length - 1].raw);
    allRawTokens.push(token3Old);

    // Force expiration in PostgreSQL to 1 hour ago
    await prisma.userInvitation.update({
      where: { id: inv3Create.data.id },
      data: { expiresAt: new Date(Date.now() - 60 * 60 * 1000) }
    });

    const expiredVerify = await apiRequest(PORT_SMTP, '/invitations/verify', {
      method: 'POST',
      body: JSON.stringify({ token: token3Old })
    });
    check('Expired token verify reports status=EXPIRED, valid=false', expiredVerify.data?.valid === false && expiredVerify.data?.status === 'EXPIRED');

    const expiredAccept = await apiRequest(PORT_SMTP, '/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token: token3Old, password: 'StrongPassword123', confirmPassword: 'StrongPassword123' })
    });
    check('Expired token accept rejected (400)', expiredAccept.status === 400);

    // Admin can resend an expired invitation to reset it to PENDING + 48h
    const resendExpired = await apiRequest(PORT_SMTP, `/invitations/${inv3Create.data.id}/resend`, {
      method: 'POST',
      headers: adminHeaders
    });
    check('Admin can resend expired invitation to reset status & 48h expiry', resendExpired.status === 200 && resendExpired.data?.status === 'PENDING');
    const token3New = extractTokenFromEmail(smtpServer.capturedEmails[smtpServer.capturedEmails.length - 1].raw);
    allRawTokens.push(token3New);

    // -----------------------------------------------------------------------
    // PART 6: Last Active Administrator Protection
    // -----------------------------------------------------------------------
    console.log('\n--- PART 6: Last Active Administrator Protection ---');

    const primaryAdmin = await prisma.user.findUnique({ where: { email: 'admin@zmhospital.com' } });
    const activeAdminCountStart = await prisma.user.count({ where: { role: 'ADMIN', status: 'Active' } });
    check('Single active admin present before protection tests', activeAdminCountStart === 1, `ActiveAdmins=${activeAdminCountStart}`);

    // 1. Cannot delete the last active Admin
    const delLastAdmin = await apiRequest(PORT_SMTP, `/users/${primaryAdmin.id}`, {
      method: 'DELETE',
      headers: adminHeaders
    });
    check('Cannot delete the last active Admin (400)', delLastAdmin.status === 400);

    // 2. Cannot demote the last active Admin
    const demoteLastAdmin = await apiRequest(PORT_SMTP, `/users/${primaryAdmin.id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        name: primaryAdmin.name,
        email: primaryAdmin.email,
        role: 'DOCTOR',
        phone: primaryAdmin.phone,
        department: primaryAdmin.department,
        status: 'Active'
      })
    });
    check('Cannot demote the last active Admin (400)', demoteLastAdmin.status === 400);

    // 3. Cannot deactivate the last active Admin
    const deactivateLastAdmin = await apiRequest(PORT_SMTP, `/users/${primaryAdmin.id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        name: primaryAdmin.name,
        email: primaryAdmin.email,
        role: 'ADMIN',
        phone: primaryAdmin.phone,
        department: primaryAdmin.department,
        status: 'Inactive'
      })
    });
    check('Cannot deactivate the last active Admin (400)', deactivateLastAdmin.status === 400);

    // 4. Cannot suspend the last active Admin
    const suspendLastAdmin = await apiRequest(PORT_SMTP, `/users/${primaryAdmin.id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        name: primaryAdmin.name,
        email: primaryAdmin.email,
        role: 'ADMIN',
        phone: primaryAdmin.phone,
        department: primaryAdmin.department,
        status: 'Suspended'
      })
    });
    check('Cannot suspend the last active Admin (400)', suspendLastAdmin.status === 400);

    // 5. Normal edit of last active Admin (keeping ADMIN + Active) IS allowed
    const normalEditLastAdmin = await apiRequest(PORT_SMTP, `/users/${primaryAdmin.id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        name: primaryAdmin.name,
        email: primaryAdmin.email,
        role: 'ADMIN',
        phone: primaryAdmin.phone,
        department: 'Executive Administration',
        status: 'Active'
      })
    });
    check('Normal profile edit on last active Admin still succeeds (200)', normalEditLastAdmin.status === 200);

    // 6. Invite & activate a second active Admin
    const invAdmin2 = await apiRequest(PORT_SMTP, '/invitations', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Second Admin Test',
        email: 'invite.admin2.p3@zmhospital.com',
        role: 'ADMIN',
        department: 'Administration'
      })
    });
    const tokenAdmin2 = extractTokenFromEmail(smtpServer.capturedEmails[smtpServer.capturedEmails.length - 1].raw);
    allRawTokens.push(tokenAdmin2);
    const acceptAdmin2 = await apiRequest(PORT_SMTP, '/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token: tokenAdmin2, password: 'AdminTwo@2026', confirmPassword: 'AdminTwo@2026' })
    });
    const admin2Id = acceptAdmin2.data.user.id;
    check('Second active Admin onboarded via invitation', acceptAdmin2.status === 200 && !!admin2Id);

    // 7. Concurrent race condition test: attempt to demote BOTH admins simultaneously
    const [race1, race2] = await Promise.all([
      apiRequest(PORT_SMTP, `/users/${admin2Id}`, {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Second Admin Test',
          email: 'invite.admin2.p3@zmhospital.com',
          role: 'STAFF',
          department: 'Administration',
          status: 'Active'
        })
      }),
      apiRequest(PORT_SMTP, `/users/${primaryAdmin.id}`, {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({
          name: primaryAdmin.name,
          email: primaryAdmin.email,
          role: 'STAFF',
          phone: primaryAdmin.phone,
          department: primaryAdmin.department,
          status: 'Active'
        })
      })
    ]);
    const raceStatuses = [race1.status, race2.status].sort();
    const activeAdminsAfterRace = await prisma.user.count({ where: { role: 'ADMIN', status: 'Active' } });
    check(
      'Atomic concurrency guard allows exactly 1 demotion and blocks the last active Admin (200 + 400)',
      raceStatuses[0] === 200 && raceStatuses[1] === 400 && activeAdminsAfterRace === 1,
      `Statuses=${raceStatuses.join(',')}, RemainingActiveAdmins=${activeAdminsAfterRace}`
    );

    // Ensure primaryAdmin is active ADMIN again before testing single-step operations on admin2
    await prisma.user.update({ where: { id: primaryAdmin.id }, data: { role: 'ADMIN', status: 'Active' } });
    await prisma.user.update({ where: { id: admin2Id }, data: { role: 'ADMIN', status: 'Active' } });

    // 8. When 2 active Admins exist, deactivating, demoting, and deleting one IS allowed
    const deactivateAdmin2 = await apiRequest(PORT_SMTP, `/users/${admin2Id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Second Admin Test',
        email: 'invite.admin2.p3@zmhospital.com',
        role: 'ADMIN',
        department: 'Administration',
        status: 'Inactive'
      })
    });
    check('Can deactivate an Admin when another active Admin exists (200)', deactivateAdmin2.status === 200);

    // Re-activate admin2, then demote
    await apiRequest(PORT_SMTP, `/users/${admin2Id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Second Admin Test',
        email: 'invite.admin2.p3@zmhospital.com',
        role: 'ADMIN',
        department: 'Administration',
        status: 'Active'
      })
    });
    const demoteAdmin2 = await apiRequest(PORT_SMTP, `/users/${admin2Id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Second Admin Test',
        email: 'invite.admin2.p3@zmhospital.com',
        role: 'DOCTOR',
        department: 'Administration',
        status: 'Active'
      })
    });
    check('Can demote an Admin when another active Admin exists (200)', demoteAdmin2.status === 200);

    // Re-promote admin2, then delete
    await apiRequest(PORT_SMTP, `/users/${admin2Id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Second Admin Test',
        email: 'invite.admin2.p3@zmhospital.com',
        role: 'ADMIN',
        department: 'Administration',
        status: 'Active'
      })
    });
    const deleteAdmin2 = await apiRequest(PORT_SMTP, `/users/${admin2Id}`, {
      method: 'DELETE',
      headers: adminHeaders
    });
    check('Can delete an Admin when another active Admin exists (200)', deleteAdmin2.status === 200);

    // -----------------------------------------------------------------------
    // PART 7: Zero Token Leakage in Application Logs
    // -----------------------------------------------------------------------
    console.log('\n--- PART 7: Application Log Leakage Check ---');
    const combinedLogs = apiWithSmtp.getLogs();
    const leakedRaw = allRawTokens.some((t) => t && combinedLogs.includes(t));
    const leakedHash = allRawTokens.some((t) => t && combinedLogs.includes(createHash('sha256').update(t).digest('hex')));
    check('Zero raw invitation tokens leaked in API stdout/stderr logs', !leakedRaw);
    check('Zero invitation token hashes leaked in API stdout/stderr logs', !leakedHash);
  } finally {
    // Cleanup test records & restore primary admin if needed
    await prisma.user.updateMany({
      where: { email: 'admin@zmhospital.com' },
      data: { role: 'ADMIN', status: 'Active' }
    });
    await prisma.userInvitation.deleteMany({ where: { email: { in: testEmails } } });
    await prisma.user.deleteMany({ where: { email: { in: testEmails } } });

    if (apiNoSmtp) await apiNoSmtp.stop();
    if (apiWithSmtp) await apiWithSmtp.stop();
    if (smtpServer) await smtpServer.close();
    await prisma.$disconnect();
  }

  console.log('\n======================================================================');
  console.log(` Phase 3 Suite Summary: ${passed} Passed, ${failed} Failed out of ${passed + failed} Checks`);
  console.log('======================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Fatal test suite error:', err);
  process.exit(1);
});
