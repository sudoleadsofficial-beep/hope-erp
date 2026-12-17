import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const NAME_RE = /^[a-zA-Z][a-zA-Z\s.'\-]*$/;
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export const ALLOWED_ROLES = ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PHARMACIST', 'STAFF'] as const;

export class CreateInvitationDto {
  @IsString()
  @Matches(NAME_RE, { message: 'Name must contain only letters, spaces, dots, or hyphens' })
  @MaxLength(191)
  name!: string;

  @IsEmail({}, { message: 'Email must be a valid email address' })
  @MaxLength(191)
  email!: string;

  @IsString()
  @IsIn(ALLOWED_ROLES, { message: 'Role must be ADMIN, DOCTOR, RECEPTIONIST, PHARMACIST, or STAFF' })
  role!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(191)
  department?: string;
}

export class VerifyInvitationDto {
  @IsString()
  @MinLength(1, { message: 'Invitation token is required' })
  @MaxLength(256)
  token!: string;
}

export class AcceptInvitationDto {
  @IsString()
  @MinLength(1, { message: 'Invitation token is required' })
  @MaxLength(256)
  token!: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @Matches(PASSWORD_RE, { message: 'Password must include uppercase, lowercase, and a number' })
  password!: string;

  @IsString()
  @MinLength(1, { message: 'Please confirm your password' })
  confirmPassword!: string;
}
