import {
  IsString, IsOptional, IsEmail, IsNotEmpty, MaxLength, MinLength, Matches,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateClinicDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  /** Auto-generated from name if omitted; must be unique */
  @IsString()
  @IsOptional()
  @MinLength(2)
  @MaxLength(80)
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug may only contain lowercase letters, numbers, and hyphens' })
  slug?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  registrationNumber?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  address?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  state?: string;

  @IsString()
  @IsOptional()
  @MaxLength(10)
  pincode?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  phone?: string;

  @IsEmail()
  @IsOptional()
  @MaxLength(254)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  email?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  timezone?: string = 'Asia/Kolkata';

  // Admin user to create with the clinic
  @IsString()
  @IsNotEmpty()
  adminFirstName!: string;

  @IsString()
  @IsNotEmpty()
  adminLastName!: string;

  @IsEmail()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  adminEmail!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  adminPassword!: string;
}
