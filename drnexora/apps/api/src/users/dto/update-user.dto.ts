import {
  IsString, IsOptional, IsBoolean, MaxLength, IsArray,
} from 'class-validator';

export class UpdateUserDto {
  @IsString() @IsOptional() @MaxLength(100) firstName?: string;
  @IsString() @IsOptional() @MaxLength(100) lastName?: string;
  @IsString() @IsOptional() @MaxLength(20) phone?: string;
  @IsBoolean() @IsOptional() isActive?: boolean;
  // Doctor profile fields
  @IsString() @IsOptional() registrationNumber?: string;
  @IsString() @IsOptional() specialization?: string;
  @IsArray() @IsString({ each: true }) @IsOptional() qualifications?: string[];
}
