import {
  IsEmail,
  IsString,
  MinLength,
  IsOptional,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Operational roles that can self-register via the public endpoint.
 * Admin-level roles (SUPER_ADMIN, ADMIN, MANAGER) must be created
 * by a SUPER_ADMIN via POST /users/admin-users.
 */
export enum RegisterableRole {
  CUSTOMER = 'CUSTOMER',
  DRIVER = 'DRIVER',
  WAREHOUSE = 'WAREHOUSE',
}

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'StrongP@ss123', minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiPropertyOptional({ example: 'John' })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Doe' })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({ example: '+1234567890' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    enum: RegisterableRole,
    default: RegisterableRole.CUSTOMER,
    description:
      'Role for the new account. Only CUSTOMER, DRIVER, and WAREHOUSE are allowed here. ' +
      'Admin-level roles must be created via the admin panel.',
  })
  @IsOptional()
  @IsEnum(RegisterableRole, {
    message: 'role must be one of: CUSTOMER, DRIVER, WAREHOUSE',
  })
  role?: RegisterableRole;
}
