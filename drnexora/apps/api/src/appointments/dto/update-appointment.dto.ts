import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { AppointmentStatus } from '@prisma/client';

export class UpdateAppointmentDto {
  @IsDateString() @IsOptional() scheduledAt?: string;
  @IsEnum(AppointmentStatus) @IsOptional() status?: AppointmentStatus;
  @IsString() @IsOptional() @MaxLength(500) notes?: string;
}
