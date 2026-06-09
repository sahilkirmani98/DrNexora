// src/consultations/consultations.module.ts
import { Module } from '@nestjs/common';
import { ConsultationsController } from './consultations.controller';
import { ConsultationsService } from './consultations.service';
import { PrescriptionsModule } from '../prescriptions/prescriptions.module';
import { MedicinesModule } from '../medicines/medicines.module';

@Module({
  imports: [PrescriptionsModule, MedicinesModule],
  controllers: [ConsultationsController],
  providers: [ConsultationsService],
})
export class ConsultationsModule {}
