import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException
} from '@nestjs/common';
import { hash } from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../common/prisma.service';
import { MailService } from '../mail/mail.service';
import { AcceptInvitationDto, CreateInvitationDto } from './dto';

const INVITATION_TTL_MS = 48 * 60 * 60 * 1000; // 48 hours

export const invitationPublicSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  department: true,
  status: true,
  expiresAt: true,
  acceptedAt: true,
  revokedAt: true,
  createdAt: true,
  updatedAt: true,
  invitedById: true,
  invitedBy: {
    select: {
      id: true,
      name: true,
      email: true
    }
  },
  userId: true
};

function generateInvitationToken(): { rawToken: string; tokenHash: string } {
  const rawToken = randomBytes(32).toString('hex');
  const tokenHash = hashInvitationToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashInvitationToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

function normalizeOptionalString(value?: string): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService
  ) {}

  async listInvitations() {
    const now = new Date();
    // Synchronize any expired pending invitations
    await this.prisma.userInvitation.updateMany({
      where: {
        status: 'PENDING',
        expiresAt: { lte: now }
      },
      data: {
        status: 'EXPIRED'
      }
    });

    return this.prisma.userInvitation.findMany({
      orderBy: { createdAt: 'desc' },
      select: invitationPublicSelect
    });
  }

  async createInvitation(
    dto: CreateInvitationDto,
    admin: { id: string; name: string }
  ) {
    // Fail fast & clearly if email transport is not configured
    this.mail.assertConfigured();

    const normalizedEmail = dto.email.trim().toLowerCase();
    const { rawToken, tokenHash } = generateInvitationToken();
    const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);

    const invitation = await this.prisma.$transaction(async (tx) => {
      // Serialize concurrent invitations for the same email
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${normalizedEmail}))`;

      const existingUser = await tx.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true }
      });
      if (existingUser) {
        throw new ConflictException('A user account with this email already exists');
      }

      const now = new Date();
      // Mark any past-due pending invitations for this email as EXPIRED
      await tx.userInvitation.updateMany({
        where: {
          email: normalizedEmail,
          status: 'PENDING',
          expiresAt: { lte: now }
        },
        data: { status: 'EXPIRED' }
      });

      const activePending = await tx.userInvitation.findFirst({
        where: {
          email: normalizedEmail,
          status: 'PENDING',
          expiresAt: { gt: now }
        },
        select: { id: true }
      });

      if (activePending) {
        throw new ConflictException(
          'An active pending invitation already exists for this email. Resend or revoke the existing invitation instead.'
        );
      }

      return tx.userInvitation.create({
        data: {
          name: dto.name.trim(),
          email: normalizedEmail,
          role: dto.role,
          phone: normalizeOptionalString(dto.phone),
          department: normalizeOptionalString(dto.department),
          tokenHash,
          status: 'PENDING',
          expiresAt,
          invitedById: admin.id
        },
        select: invitationPublicSelect
      });
    });

    try {
      await this.mail.sendInvitationEmail({
        to: invitation.email,
        recipientName: invitation.name,
        role: invitation.role,
        department: invitation.department,
        invitedByName: admin.name,
        rawToken,
        expiresAt
      });
    } catch (error) {
      // Roll back the unsent invitation so we never claim an invitation was sent
      await this.prisma.userInvitation.delete({ where: { id: invitation.id } }).catch((cleanupErr) => {
        this.logger.error(`Failed to clean up unsent invitation ${invitation.id}: ${String(cleanupErr)}`);
      });
      throw error;
    }

    return invitation;
  }

  async resendInvitation(
    id: string,
    admin: { id: string; name: string }
  ) {
    this.mail.assertConfigured();

    const { rawToken, tokenHash: newTokenHash } = generateInvitationToken();
    const newExpiresAt = new Date(Date.now() + INVITATION_TTL_MS);

    const { updated, previous } = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.userInvitation.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException('Invitation not found');
      }

      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${existing.email}))`;

      if (existing.status === 'ACCEPTED') {
        throw new BadRequestException('Cannot resend an invitation that has already been accepted');
      }
      if (existing.status === 'REVOKED') {
        throw new BadRequestException('Cannot resend a revoked invitation. Create a new invitation instead.');
      }

      const existingUser = await tx.user.findUnique({
        where: { email: existing.email },
        select: { id: true }
      });
      if (existingUser) {
        throw new ConflictException('A user account with this email already exists');
      }

      // If resending an expired invitation, ensure no other active pending invite exists for same email
      const now = new Date();
      const otherActive = await tx.userInvitation.findFirst({
        where: {
          email: existing.email,
          status: 'PENDING',
          expiresAt: { gt: now },
          id: { not: existing.id }
        },
        select: { id: true }
      });
      if (otherActive) {
        throw new ConflictException('Another active pending invitation already exists for this email');
      }

      const prev = {
        tokenHash: existing.tokenHash,
        status: existing.status,
        expiresAt: existing.expiresAt,
        invitedById: existing.invitedById
      };

      const upd = await tx.userInvitation.update({
        where: { id: existing.id },
        data: {
          tokenHash: newTokenHash,
          status: 'PENDING',
          expiresAt: newExpiresAt,
          invitedById: admin.id
        },
        select: invitationPublicSelect
      });

      return { updated: upd, previous: prev };
    });

    try {
      await this.mail.sendInvitationEmail({
        to: updated.email,
        recipientName: updated.name,
        role: updated.role,
        department: updated.department,
        invitedByName: admin.name,
        rawToken,
        expiresAt: newExpiresAt
      });
    } catch (error) {
      // Restore previous token/expiration if email dispatch failed
      await this.prisma.userInvitation
        .update({
          where: { id: updated.id },
          data: {
            tokenHash: previous.tokenHash,
            status: previous.status,
            expiresAt: previous.expiresAt,
            invitedById: previous.invitedById
          }
        })
        .catch((rollbackErr) => {
          this.logger.error(`Failed to roll back resent invitation ${updated.id}: ${String(rollbackErr)}`);
        });
      throw error;
    }

    return updated;
  }

  async revokeInvitation(id: string) {
    const existing = await this.prisma.userInvitation.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Invitation not found');
    }
    if (existing.status === 'ACCEPTED') {
      throw new BadRequestException('Cannot revoke an invitation that has already been accepted');
    }
    if (existing.status === 'REVOKED') {
      throw new BadRequestException('Invitation is already revoked');
    }

    return this.prisma.userInvitation.update({
      where: { id },
      data: {
        status: 'REVOKED',
        revokedAt: new Date()
      },
      select: invitationPublicSelect
    });
  }

  async verifyInvitation(rawToken: string) {
    const trimmed = rawToken?.trim();
    if (!trimmed || trimmed.length < 32) {
      return {
        valid: false,
        status: 'INVALID',
        message: 'This invitation link is invalid.'
      };
    }

    const tokenHash = hashInvitationToken(trimmed);
    const invitation = await this.prisma.userInvitation.findUnique({
      where: { tokenHash }
    });

    if (!invitation) {
      return {
        valid: false,
        status: 'INVALID',
        message: 'This invitation link is invalid or has been replaced by a newer invitation.'
      };
    }

    if (invitation.status === 'ACCEPTED') {
      return {
        valid: false,
        status: 'ACCEPTED',
        message: 'This invitation has already been accepted. Please sign in with your account.'
      };
    }

    if (invitation.status === 'REVOKED') {
      return {
        valid: false,
        status: 'REVOKED',
        message: 'This invitation has been revoked by an administrator.'
      };
    }

    const now = new Date();
    if (invitation.status === 'EXPIRED' || invitation.expiresAt <= now) {
      if (invitation.status === 'PENDING') {
        await this.prisma.userInvitation.update({
          where: { id: invitation.id },
          data: { status: 'EXPIRED' }
        });
      }
      return {
        valid: false,
        status: 'EXPIRED',
        message: 'This invitation has expired. Please contact your hospital administrator to resend it.',
        invitation: {
          name: invitation.name,
          email: invitation.email,
          role: invitation.role,
          department: invitation.department,
          expiresAt: invitation.expiresAt
        }
      };
    }

    return {
      valid: true,
      status: 'PENDING',
      invitation: {
        name: invitation.name,
        email: invitation.email,
        role: invitation.role,
        department: invitation.department,
        expiresAt: invitation.expiresAt
      }
    };
  }

  async acceptInvitation(dto: AcceptInvitationDto) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const trimmedToken = dto.token.trim();
    if (trimmedToken.length < 32) {
      throw new BadRequestException('Invalid invitation token');
    }

    const tokenHash = hashInvitationToken(trimmedToken);

    // Pre-check invitation before running expensive bcrypt hashing
    const precheck = await this.prisma.userInvitation.findUnique({
      where: { tokenHash }
    });

    if (!precheck) {
      throw new BadRequestException('Invalid invitation token');
    }
    if (precheck.status === 'ACCEPTED') {
      throw new BadRequestException('This invitation has already been used');
    }
    if (precheck.status === 'REVOKED') {
      throw new BadRequestException('This invitation has been revoked by an administrator');
    }
    if (precheck.status === 'EXPIRED' || precheck.expiresAt <= new Date()) {
      if (precheck.status === 'PENDING') {
        await this.prisma.userInvitation.update({
          where: { id: precheck.id },
          data: { status: 'EXPIRED' }
        });
      }
      throw new BadRequestException('This invitation has expired. Please ask an administrator to resend it.');
    }

    // Hash password with bcrypt (12 salt rounds, matching existing policy) outside the DB lock
    const passwordHash = await hash(dto.password, 12);

    const createdUser = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${precheck.email}))`;

      const now = new Date();
      const claimed = await tx.userInvitation.updateMany({
        where: {
          id: precheck.id,
          tokenHash,
          status: 'PENDING',
          expiresAt: { gt: now }
        },
        data: {
          status: 'ACCEPTED',
          acceptedAt: now
        }
      });

      if (claimed.count !== 1) {
        throw new BadRequestException('This invitation is no longer valid or has already been used');
      }

      const existingUser = await tx.user.findUnique({
        where: { email: precheck.email },
        select: { id: true }
      });
      if (existingUser) {
        throw new ConflictException('A user account with this email already exists');
      }

      const user = await tx.user.create({
        data: {
          name: precheck.name,
          email: precheck.email,
          passwordHash,
          role: precheck.role,
          phone: precheck.phone,
          department: precheck.department,
          status: 'Active'
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          phone: true,
          department: true,
          status: true,
          createdAt: true
        }
      });

      await tx.userInvitation.update({
        where: { id: precheck.id },
        data: { userId: user.id }
      });

      return user;
    });

    this.logger.log(`User account activated via invitation for ${createdUser.email} (role=${createdUser.role})`);

    return {
      success: true,
      message: 'Your account has been activated. You can now sign in.',
      user: createdUser
    };
  }
}
