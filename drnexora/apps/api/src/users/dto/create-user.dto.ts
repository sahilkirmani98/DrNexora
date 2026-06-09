import {
  IsString, IsEmail, IsEnum, IsOptional, MinLength, MaxLength, IsArray,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { UserRole } from '@prisma/client';

export class CreateUserDto {
  @IsEmail()
  @MaxLength(254)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;

  @IsEnum(UserRole)
  role!: UserRole;

  @IsString() @MaxLength(100) firstName!: string;
  @IsString() @MaxLength(100) lastName!: string;

  @IsString() @IsOptional() @MaxLength(20) phone?: string;

  // Doctor-specific (only used when role === DOCTOR)
  @IsString() @IsOptional() registrationNumber?: string;
  @IsString() @IsOptional() specialization?: string;
  @IsArray() @IsString({ each: true }) @IsOptional() qualifications?: string[];
}
