// src/medicines/dto/admin-medicine.dto.ts
import {
  IsString, IsOptional, IsBoolean, IsEnum, MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MedicineType, MedicineRoute } from '@prisma/client';

export class CreateMedicineAdminDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  genericName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  brandName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  strength?: string;

  @ApiPropertyOptional({ enum: MedicineType })
  @IsOptional()
  @IsEnum(MedicineType)
  type?: MedicineType;

  @ApiPropertyOptional({ enum: MedicineRoute })
  @IsOptional()
  @IsEnum(MedicineRoute)
  route?: MedicineRoute;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  manufacturer?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  composition?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;
}

export class UpdateMedicineAdminDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  genericName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  brandName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  strength?: string;

  @ApiPropertyOptional({ enum: MedicineType })
  @IsOptional()
  @IsEnum(MedicineType)
  type?: MedicineType;

  @ApiPropertyOptional({ enum: MedicineRoute })
  @IsOptional()
  @IsEnum(MedicineRoute)
  route?: MedicineRoute;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  manufacturer?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  composition?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
