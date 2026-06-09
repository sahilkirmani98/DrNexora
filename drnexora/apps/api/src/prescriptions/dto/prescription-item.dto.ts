// src/prescriptions/dto/prescription-item.dto.ts
import {
  IsString,
  IsOptional,
  IsNumber,
  Min,
  IsInt,
  IsEnum,
  MaxLength,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MealTiming, MedicineType, MedicineRoute } from '@prisma/client';

export class PrescriptionItemDto {
  /**
   * Nullable — allow freetext medicines not yet in the catalogue.
   * If provided, must reference a medicine in the same clinic.
   */
  @IsString()
  @IsOptional()
  medicineId?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  medicineName!: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  genericName?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  strength?: string | null;

  @IsEnum(MedicineType)
  @IsOptional()
  medicineType?: MedicineType = MedicineType.TABLET;

  @IsEnum(MedicineRoute)
  @IsOptional()
  route?: MedicineRoute = MedicineRoute.ORAL;

  /** e.g. "1-0-1", "BD", "SOS" */
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  dosageNotation!: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Type(() => Number)
  morningDose!: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Type(() => Number)
  afternoonDose!: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Type(() => Number)
  nightDose!: number;

  @IsEnum(MealTiming)
  timing!: MealTiming;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  durationDays?: number | null;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  durationLabel?: string | null;

  @IsInt()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  quantity?: number | null;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  instructions?: string | null;

  @IsInt()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  sortOrder?: number = 0;
}
