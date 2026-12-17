import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';

export type InvitationEmailPayload = {
  to: string;
  recipientName: string;
  role: string;
  department?: string | null;
  invitedByName: string;
  rawToken: string;
  expiresAt: Date;
};

const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Administrator',
  DOCTOR: 'Doctor',
  RECEPTIONIST: 'Receptionist',
  PHARMACIST: 'Pharmacist',
  STAFF: 'Staff'
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  private getFrontendBaseUrl(): string {
    const explicit = process.env.FRONTEND_URL?.trim();
    if (explicit) {
      return explicit.replace(/\/+$/, '');
    }

    const webOrigin = process.env.WEB_ORIGIN
      ?.split(',')
      .map((o) => o.trim())
      .find((o) => o && o !== '*');

    if (webOrigin) {
      return webOrigin.replace(/\/+$/, '');
    }

    throw new ServiceUnavailableException(
      'Frontend base URL is not configured. Set FRONTEND_URL (or WEB_ORIGIN) in the backend environment.'
    );
  }

  private getMissingConfigKeys(): string[] {
    const required = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'];
    return required.filter((key) => !process.env[key]?.trim());
  }

  public isConfigured(): boolean {
    return this.getMissingConfigKeys().length === 0;
  }

  public assertConfigured(): void {
    const missing = this.getMissingConfigKeys();
    if (missing.length > 0) {
      throw new ServiceUnavailableException(
        `Email service is not configured. Missing environment variables: ${missing.join(', ')}. ` +
          'Configure SMTP credentials in apps/api/.env before sending invitations.'
      );
    }
    this.getFrontendBaseUrl();
  }

  private createTransporter(): Transporter {
    const host = process.env.SMTP_HOST!.trim();
    const port = Number(process.env.SMTP_PORT!.trim());
    if (!Number.isInteger(port) || port <= 0 || port > 65535) {
      throw new ServiceUnavailableException('Email service configuration error: SMTP_PORT must be a valid port number.');
    }

    const secureEnv = process.env.SMTP_SECURE?.trim().toLowerCase();
    const secure = secureEnv ? secureEnv === 'true' : port === 465;

    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER!.trim(),
        pass: process.env.SMTP_PASS!
      },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000
    });
  }

  public async sendInvitationEmail(payload: InvitationEmailPayload): Promise<void> {
    this.assertConfigured();

    const frontendBaseUrl = this.getFrontendBaseUrl();
    const inviteUrl = `${frontendBaseUrl}/accept-invite?token=${encodeURIComponent(payload.rawToken)}`;
    const roleLabel = ROLE_LABELS[payload.role] ?? payload.role;
    const expiresFormatted = payload.expiresAt.toUTCString();

    const safeName = escapeHtml(payload.recipientName);
    const safeRole = escapeHtml(roleLabel);
    const safeDepartment = payload.department ? escapeHtml(payload.department) : null;
    const safeInviter = escapeHtml(payload.invitedByName);
    const safeUrl = escapeHtml(inviteUrl);
    const safeExpires = escapeHtml(expiresFormatted);

    const subject = 'You are invited to join HOPE ERP';

    const text = [
      `Hello ${payload.recipientName},`,
      '',
      `${payload.invitedByName} has invited you to activate your staff account on HOPE ERP.`,
      '',
      `Assigned Role: ${roleLabel}`,
      ...(payload.department ? [`Department: ${payload.department}`] : []),
      `Invitation Expires: ${expiresFormatted} (valid for 48 hours)`,
      '',
      'To set your password and activate your account, open the secure link below:',
      inviteUrl,
      '',
      'This link can only be used once. If you did not expect this invitation, you can safely ignore this email.',
      '',
      '— HOPE ERP Administration'
    ].join('\n');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>HOPE ERP Account Invitation</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F7FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#263548;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#FFFFFF;border-radius:12px;border:1px solid #E2E8F0;overflow:hidden;">
          <tr>
            <td style="background:#2457A7;padding:24px 32px;color:#FFFFFF;">
              <div style="font-size:20px;font-weight:700;letter-spacing:0.3px;">HOPE ERP</div>
              <div style="font-size:13px;color:#DBEAFE;margin-top:4px;">Hospital Management &amp; Clinical Operations</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 16px 0;font-size:20px;font-weight:700;color:#1E293B;">You have been invited to HOPE ERP</h1>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#334155;">
                Hello <strong>${safeName}</strong>,
              </p>
              <p style="margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#334155;">
                <strong>${safeInviter}</strong> has invited you to join <strong>HOPE ERP</strong>. Please set up your private password to activate your account.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 20px;font-size:14px;line-height:1.7;color:#334155;">
                    <div><strong>Assigned Role:</strong> ${safeRole}</div>
                    ${safeDepartment ? `<div><strong>Department:</strong> ${safeDepartment}</div>` : ''}
                    <div><strong>Expires:</strong> ${safeExpires} (48 hours)</div>
                  </td>
                </tr>
              </table>
              <div style="text-align:center;margin:28px 0;">
                <a href="${safeUrl}" style="display:inline-block;background:#2457A7;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:15px;padding:12px 28px;border-radius:8px;">
                  Set Password &amp; Activate Account
                </a>
              </div>
              <p style="margin:0 0 8px 0;font-size:13px;color:#64748B;">
                If the button above does not open, copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 20px 0;font-size:12px;word-break:break-all;color:#2457A7;">
                ${safeUrl}
              </p>
              <hr style="border:none;border-top:1px solid #E2E8F0;margin:24px 0;" />
              <p style="margin:0;font-size:12px;line-height:1.5;color:#64748B;">
                This invitation link is single-use and expires automatically after 48 hours. If you were not expecting this email, please ignore it or contact your hospital administrator.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const transporter = this.createTransporter();
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM!.trim(),
        to: payload.to,
        subject,
        text,
        html
      });
      this.logger.log(`Invitation email dispatched to ${payload.to} (role=${payload.role})`);
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Unknown SMTP error';
      // Never log invitation tokens or SMTP passwords
      this.logger.error(`Failed to dispatch invitation email to ${payload.to}: ${reason}`);
      throw new ServiceUnavailableException(
        'Failed to deliver invitation email via SMTP. Please verify email server settings and try again.'
      );
    } finally {
      transporter.close();
    }
  }
}
