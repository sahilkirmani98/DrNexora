// src/consultations/dto/create-consultation.dto.ts
import { IsString, IsOptional } from 'class-validator';

export class CreateConsultationDto {
  @IsString()
  patientId!: string;

  @IsString()
  @IsOptional()
  appointmentId?: string;
}
