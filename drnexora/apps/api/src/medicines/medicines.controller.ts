// src/medicines/medicines.controller.ts
import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { MedicinesService } from './medicines.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { SearchMedicineDto } from './dto/search-medicine.dto';
import type {
  MedicineResponse,
  DosagePresetResponse,
  ToggleFavoriteResponse,
  MedicineSearchResponse,
} from './dto/medicine-response.dto';

@Controller('medicines')
@UseGuards(JwtAuthGuard)
export class MedicinesController {
  constructor(private readonly medicinesService: MedicinesService) {}

  /** GET /medicines/favorites — doctor's starred medicines */
  @Get('favorites')
  getFavorites(@CurrentUser() user: JwtPayload): Promise<MedicineResponse[]> {
    return this.medicinesService.getFavorites(user.sub);
  }

  /** GET /medicines/recent — recently used (up to 20) */
  @Get('recent')
  getRecents(@CurrentUser() user: JwtPayload): Promise<MedicineResponse[]> {
    return this.medicinesService.getRecents(user.sub, 20);
  }

  /** GET /medicines/dosage-presets — clinic + doctor presets */
  @Get('dosage-presets')
  getDosagePresets(@CurrentUser() user: JwtPayload): Promise<DosagePresetResponse[]> {
    return this.medicinesService.getDosagePresets(user.clinicId, user.sub);
  }

  /** GET /medicines/search?q=&limit=&offset= */
  @Get('search')
  search(
    @CurrentUser() user: JwtPayload,
    @Query() dto: SearchMedicineDto,
  ): Promise<MedicineSearchResponse> {
    return this.medicinesService.search(user.clinicId, user.sub, dto);
  }

  /** GET /medicines — all medicines for clinic */
  @Get()
  getAll(
    @CurrentUser() user: JwtPayload,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ): Promise<MedicineSearchResponse> {
    return this.medicinesService.getAll(user.clinicId, user.sub, limit, offset);
  }

  /** GET /medicines/:id */
  @Get(':id')
  getById(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<MedicineResponse> {
    return this.medicinesService.getById(id, user.sub);
  }

  /** POST /medicines/:id/favorite — toggle */
  @Post(':id/favorite')
  @HttpCode(HttpStatus.OK)
  toggleFavorite(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<ToggleFavoriteResponse> {
    return this.medicinesService.toggleFavorite(user.sub, id);
  }
}
