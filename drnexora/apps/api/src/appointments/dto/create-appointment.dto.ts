import {
  IsString, IsDateString, IsOptional, MaxLength, IsNotEmpty,
} from 'class-validator';

export class CreateAppointmentDto {
  @IsString() @IsNotEmpty() patientId!: string;
  @IsString() @IsNotEmpty() doctorId!: string;
  @IsDateString() scheduledAt!: string;
  @IsString() @IsOptional() @MaxLength(500) notes?: string;
}
