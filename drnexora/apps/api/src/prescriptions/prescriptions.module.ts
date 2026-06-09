// src/prescriptions/prescriptions.module.ts
import { Module } from '@nestjs/common';
import { PrescriptionsService }              from './prescriptions.service';
import { PrescriptionsController }           from './prescriptions.controller';
import { PrescriptionTemplatesController }   from './prescription-templates.controller';
import { MedicinesModule }                   from '../medicines/medicines.module';
import { PdfModule }                         from '../pdf/pdf.module';

@Module({
  imports:     [MedicinesModule, PdfModule],
  controllers: [PrescriptionsController, PrescriptionTemplatesController],
  providers:   [PrescriptionsService],
})
export class PrescriptionsModule {}
