// src/prescriptions/dto/update-prescription.dto.ts
import {
  IsString,
  IsOptional,
  IsArray,
  IsDateString,
  MaxLength,
  ArrayMaxSize,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PrescriptionItemDto } from './prescription-item.dto';

/**
 * All fields optional — any combination may be sent during an autosave.
 * When `items` is present the entire items array is replaced (delete + insert).
 * Omitting `items` leaves existing items untouched.
 */
export class UpdatePrescriptionDto {
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(20)
  @IsOptional()
  diagnosis?: string[];

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  complaints?: string;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  advice?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  examinationFindings?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  notes?: string;

  /** ISO date string, e.g. "2025-08-01". Pass null to clear. */
  @IsDateString()
  @IsOptional()
  followUpDate?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  followUpNotes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PrescriptionItemDto)
  @IsOptional()
  items?: PrescriptionItemDto[];
}
