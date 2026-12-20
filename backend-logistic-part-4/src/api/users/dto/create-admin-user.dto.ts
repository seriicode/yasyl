import {
  IsEmail,
  IsString,
  MinLength,
  IsOptional,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Admin-level roles that can only be created by a SUPER_ADMIN
 * via POST /users/admin-users. These roles cannot self-register.
 */
export enum AdminRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
}

export class CreateAdminUserDto {
  @ApiProperty({ example: 'newadmin@yuusell.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'StrongP@ss123', minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({
    enum: AdminRole,
    description:
      'Role for the new admin account. Only ADMIN or MANAGER allowed.',
  })
  @IsEnum(AdminRole, { message: 'role must be one of: ADMIN, MANAGER' })
  role!: AdminRole;

  @ApiPropertyOptional({ example: 'Jane' })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Smith' })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({ example: '+1234567890' })
  @IsOptional()
  @IsString()
  phone?: string;
}
