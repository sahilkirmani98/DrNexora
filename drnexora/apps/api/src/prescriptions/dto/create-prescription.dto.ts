// src/prescriptions/dto/create-prescription.dto.ts
import {
  IsString,
  IsOptional,
  IsArray,
  IsDateString,
  MaxLength,
  ArrayMaxSize,
  ValidateNested,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PrescriptionItemDto } from './prescription-item.dto';

export class CreatePrescriptionDto {
  @IsString()
  @IsNotEmpty()
  patientId!: string;

  /**
   * When provided, the prescription is linked to this appointment.
   * If a DRAFT already exists for the appointment it is returned instead of
   * creating a duplicate.
   */
  @IsString()
  @IsOptional()
  appointmentId?: string;

  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(20)
  @IsOptional()
  diagnosis?: string[] = [];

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

  /** ISO date string, e.g. "2025-08-01" */
  @IsDateString()
  @IsOptional()
  followUpDate?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  followUpNotes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PrescriptionItemDto)
  @IsOptional()
  items?: PrescriptionItemDto[] = [];
}
