// src/auth/dto/login.dto.ts
import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  IsOptional,
  IsBoolean,
} from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * POST /api/v1/auth/login
 *
 * Credentials are validated strictly:
 * - email is normalised to lowercase
 * - password length is bounded to prevent DoS via bcrypt cost
 */
export class LoginDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @MaxLength(254, { message: 'Email is too long' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  email!: string;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters' })
  @MaxLength(72, { message: 'Password exceeds maximum length' }) // bcrypt 72-byte limit
  password!: string;

  /**
   * Optional: extend refresh-token TTL to 90 days instead of the default 30.
   * Useful for trusted clinic devices.
   */
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}
