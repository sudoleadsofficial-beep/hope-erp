import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { hash } from 'bcryptjs';
import { Role } from '../auth/roles';
import { PrismaService } from '../common/prisma.service';
import { UpdateUserDto } from './dto';

// Transaction-scoped advisory lock key for atomic last-active-admin enforcement
const ADMIN_MUTATION_LOCK_KEY = 7001001;

export const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  department: true,
  status: true,
  createdAt: true
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async listUsers(take?: string, skip?: string) {
    const limit = Math.min(Number(take ?? 500), 500);
    const offset = Math.max(Number(skip ?? 0), 0);
    return this.prisma.user.findMany({
      orderBy: { name: 'asc' },
      select: userSelect,
      take: limit,
      skip: offset
    });
  }

  async updateUser(id: string, body: UpdateUserDto) {
    const normalizedEmail = body.email.trim().toLowerCase();
    // Hash password before acquiring DB advisory lock
    const passwordData = body.password ? { passwordHash: await hash(body.password, 12) } : {};

    return this.prisma.$transaction(async (tx) => {
      // Serialize concurrent admin role/status mutations to prevent race conditions
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${ADMIN_MUTATION_LOCK_KEY})`;

      const target = await tx.user.findUnique({ where: { id } });
      if (!target) {
        throw new NotFoundException('User not found');
      }

      if (normalizedEmail !== target.email) {
        const duplicate = await tx.user.findUnique({
          where: { email: normalizedEmail },
          select: { id: true }
        });
        if (duplicate && duplicate.id !== id) {
          throw new ConflictException('A user with this email address already exists');
        }
      }

      const nextRole = body.role;
      const nextStatus = body.status ?? target.status;

      if (target.role === Role.ADMIN && target.status === 'Active') {
        const isDemoting = nextRole !== Role.ADMIN;
        const isDeactivating = nextStatus !== 'Active';

        if (isDemoting || isDeactivating) {
          const otherActiveAdmins = await tx.user.count({
            where: {
              role: Role.ADMIN,
              status: 'Active',
              id: { not: id }
            }
          });

          if (otherActiveAdmins === 0) {
            if (isDemoting) {
              throw new BadRequestException(
                'Cannot demote the last active administrator. Assign another active administrator first.'
              );
            }
            throw new BadRequestException(
              'Cannot deactivate or suspend the last active administrator. Ensure another active administrator exists first.'
            );
          }
        }
      }

      return tx.user.update({
        where: { id },
        data: {
          name: body.name,
          email: normalizedEmail,
          role: nextRole,
          phone: body.phone,
          department: body.department,
          status: nextStatus,
          ...passwordData
        },
        select: userSelect
      });
    });
  }

  async deleteUser(id: string) {
    return this.prisma.$transaction(async (tx) => {
      // Serialize concurrent admin deletions to prevent race conditions
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${ADMIN_MUTATION_LOCK_KEY})`;

      const target = await tx.user.findUnique({ where: { id } });
      if (!target) {
        throw new NotFoundException('User not found');
      }

      if (target.role === Role.ADMIN && target.status === 'Active') {
        const otherActiveAdmins = await tx.user.count({
          where: {
            role: Role.ADMIN,
            status: 'Active',
            id: { not: id }
          }
        });

        if (otherActiveAdmins === 0) {
          throw new BadRequestException(
            'Cannot delete the last active administrator. Ensure another active administrator exists first.'
          );
        }
      }

      return tx.user.delete({
        where: { id },
        select: userSelect
      });
    });
  }
}
