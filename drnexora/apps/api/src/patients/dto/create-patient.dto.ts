import {
  IsString, IsOptional, IsEmail, IsNotEmpty, MaxLength, IsEnum,
  IsInt, Min, Max, IsArray,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { Gender, BloodGroup } from '@prisma/client';

export class CreatePatientDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  firstName!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  lastName!: string;

  @IsEnum(Gender)
  gender!: Gender;

  @IsEnum(BloodGroup)
  bloodGroup!: BloodGroup;

  @IsInt()
  @Min(0)
  @Max(150)
  @Type(() => Number)
  @IsOptional()
  age?: number;

  @IsString()
  @IsOptional()
  ageUnit?: string = 'years';

  @IsString()
  @IsOptional()
  @MaxLength(15)
  phone?: string;

  @IsEmail()
  @IsOptional()
  @MaxLength(254)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  email?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  allergies?: string[] = [];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  chronicConditions?: string[] = [];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  currentMedications?: string[] = [];
}
