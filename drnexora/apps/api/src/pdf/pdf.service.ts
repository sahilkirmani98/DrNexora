// src/pdf/pdf.service.ts
/**
 * Prescription PDF generation using PDFKit (no headless browser required).
 * Produces an A4 PDF with clinic header, patient details, Rx symbol,
 * medicine table, clinical notes, doctor signature block, and footer.
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Response } from 'express';
// PDFKit types — installed as a dependency
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PDFDocument = require('pdfkit') as new (opts?: object) => PDFKit.PDFDocument;

// ── Helpers ───────────────────────────────────────────────────────────────────

function decimalToNumber(v: { toString(): string } | number): number {
  return typeof v === 'number' ? v : parseFloat(v.toString());
}

function formatDosage(item: {
  morningDose:   { toString(): string } | number;
  afternoonDose: { toString(): string } | number;
  nightDose:     { toString(): string } | number;
  dosageNotation: string;
}): string {
  const m = decimalToNumber(item.morningDose);
  const a = decimalToNumber(item.afternoonDose);
  const n = decimalToNumber(item.nightDose);
  return `${m}-${a}-${n}  (${item.dosageNotation})`;
}

function timingLabel(t: string): string {
  const MAP: Record<string, string> = {
    BEFORE_MEAL:   'Before meal',
    AFTER_MEAL:    'After meal',
    WITH_MEAL:     'With meal',
    EMPTY_STOMACH: 'Empty stomach',
    AS_NEEDED:     'As needed',
    BEDTIME:       'Bedtime',
  };
  return MAP[t] ?? t;
}

// ── colours / layout constants ────────────────────────────────────────────────

const BRAND_BLUE = '#1D4ED8';
const GREY_DARK  = '#1E293B';
const GREY_MID   = '#64748B';
const PAGE_W     = 595.28;  // A4 pts
const PAGE_H     = 841.89;
const MARGIN     = 48;
const CONTENT_W  = PAGE_W - MARGIN * 2;

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable()
export class PdfService {
  constructor(private readonly prisma: PrismaService) {}

  async streamPrescriptionPdf(
    prescriptionId: string,
    clinicId: string,
    res: Response,
  ): Promise<void> {
    // ── Fetch prescription ─────────────────────────────────────────────────
    const rx = await this.prisma.prescription.findFirst({
      where: { id: prescriptionId, clinicId },
      include: {
        clinic:  true,
        patient: true,
        doctor: {
          include: { doctorProfile: true },
        },
        items: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!rx) throw new NotFoundException('Prescription not found');

    const clinic  = rx.clinic;
    const patient = rx.patient;
    const doctor  = rx.doctor;
    const profile = doctor.doctorProfile;

    // ── Stream headers ─────────────────────────────────────────────────────
    const filename = `Rx_${rx.prescriptionNumber.replace(/\//g, '-')}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    // ── Build PDF ──────────────────────────────────────────────────────────
    const doc = new PDFDocument({
      size:    'A4',
      margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
      info: {
        Title:   `Prescription ${rx.prescriptionNumber}`,
        Author:  `Dr. ${doctor.firstName} ${doctor.lastName}`,
        Creator: 'DrNexora',
      },
    });

    doc.pipe(res);

    let y = MARGIN;

    // ──────────────────────────────── HEADER ────────────────────────────────
    // Blue top bar
    doc
      .rect(0, 0, PAGE_W, 6)
      .fill(BRAND_BLUE);

    y = 18;

    // Clinic name
    doc
      .font('Helvetica-Bold')
      .fontSize(16)
      .fillColor(GREY_DARK)
      .text(clinic.name, MARGIN, y, { width: CONTENT_W * 0.65 });

    // Rx number (top-right)
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(GREY_MID)
      .text(`Rx #${rx.prescriptionNumber}`, MARGIN + CONTENT_W * 0.65, y, {
        width: CONTENT_W * 0.35,
        align: 'right',
      });

    y += 20;

    // Clinic contact line
    const contactParts: string[] = [];
    if (clinic.address) contactParts.push(clinic.address);
    if (clinic.city)    contactParts.push(clinic.city);
    if (clinic.phone)   contactParts.push(`Ph: ${clinic.phone}`);

    if (contactParts.length) {
      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor(GREY_MID)
        .text(contactParts.join('  •  '), MARGIN, y, { width: CONTENT_W });
      y += 13;
    }

    // Doctor line
    const quals = profile?.qualifications?.join(', ') ?? '';
    const spec  = profile?.specialization ? ` | ${profile.specialization}` : '';
    const regNo = profile?.registrationNumber ? `  •  Reg: ${profile.registrationNumber}` : '';
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(BRAND_BLUE)
      .text(
        `Dr. ${doctor.firstName} ${doctor.lastName}  ${quals}${spec}${regNo}`,
        MARGIN, y, { width: CONTENT_W },
      );
    y += 14;

    // Divider
    doc
      .moveTo(MARGIN, y).lineTo(PAGE_W - MARGIN, y)
      .strokeColor('#CBD5E1').lineWidth(0.5).stroke();
    y += 10;

    // ──────────────────────────────── PATIENT BLOCK ─────────────────────────
    const patientAge = patient.age
      ? `${patient.age} ${patient.ageUnit ?? 'yrs'}`
      : '';

    const col1 = MARGIN;
    const col2 = MARGIN + CONTENT_W * 0.35;
    const col3 = MARGIN + CONTENT_W * 0.65;
    const col4 = MARGIN + CONTENT_W * 0.82;

    function labelValue(lx: number, ly: number, label: string, value: string) {
      doc.font('Helvetica').fontSize(8).fillColor(GREY_MID)
         .text(label, lx, ly);
      doc.font('Helvetica-Bold').fontSize(9).fillColor(GREY_DARK)
         .text(value, lx, ly + 10, { width: CONTENT_W * 0.3 });
    }

    labelValue(col1, y, 'PATIENT', `${patient.firstName} ${patient.lastName}`);
    labelValue(col2, y, 'UHID',    patient.uhid);
    labelValue(col3, y, 'AGE / GENDER', `${patientAge} / ${patient.gender}`);
    labelValue(col4, y, 'DATE',    new Date(rx.createdAt).toLocaleDateString('en-IN'));

    y += 32;

    if (patient.allergies?.length) {
      doc
        .font('Helvetica-Bold').fontSize(8).fillColor('#DC2626')
        .text(`⚠ Allergies: ${patient.allergies.join(', ')}`, MARGIN, y);
      y += 14;
    }

    // Divider
    doc.moveTo(MARGIN, y).lineTo(PAGE_W - MARGIN, y)
       .strokeColor('#CBD5E1').lineWidth(0.5).stroke();
    y += 12;

    // ──────────────────────────────── Rx SYMBOL + DIAGNOSIS ─────────────────
    if (rx.complaints || rx.diagnosis?.length || rx.examinationFindings) {
      if (rx.complaints) {
        doc.font('Helvetica').fontSize(8).fillColor(GREY_MID).text('Chief Complaints', MARGIN, y);
        y += 11;
        doc.font('Helvetica').fontSize(9).fillColor(GREY_DARK)
           .text(rx.complaints, MARGIN, y, { width: CONTENT_W });
        y += doc.heightOfString(rx.complaints, { width: CONTENT_W }) + 8;
      }
      if (rx.diagnosis?.length) {
        doc.font('Helvetica').fontSize(8).fillColor(GREY_MID).text('Diagnosis', MARGIN, y);
        y += 11;
        doc.font('Helvetica-Bold').fontSize(9.5).fillColor(GREY_DARK)
           .text(rx.diagnosis.join('  |  '), MARGIN, y, { width: CONTENT_W });
        y += 18;
      }
      doc.moveTo(MARGIN, y).lineTo(PAGE_W - MARGIN, y)
         .strokeColor('#E2E8F0').lineWidth(0.5).stroke();
      y += 10;
    }

    // Big Rx symbol
    doc
      .font('Helvetica-Bold').fontSize(26).fillColor(BRAND_BLUE)
      .text('℞', MARGIN, y);
    y += 36;

    // ──────────────────────────────── MEDICINES TABLE ────────────────────────
    if (rx.items.length === 0) {
      doc.font('Helvetica').fontSize(10).fillColor(GREY_MID)
         .text('No medicines prescribed.', MARGIN, y);
      y += 20;
    } else {
      // Table header
      const COL = {
        no:      { x: MARGIN,            w: 22  },
        name:    { x: MARGIN + 22,       w: 170 },
        dose:    { x: MARGIN + 192,      w: 115 },
        timing:  { x: MARGIN + 307,      w: 90  },
        dur:     { x: MARGIN + 397,      w: 55  },
        qty:     { x: MARGIN + 452,      w: 47  },
      };

      doc.rect(MARGIN, y, CONTENT_W, 16).fill('#EFF6FF');
      doc.font('Helvetica-Bold').fontSize(8).fillColor(BRAND_BLUE);
      doc.text('#',        COL.no.x,     y + 4);
      doc.text('Medicine', COL.name.x,   y + 4);
      doc.text('Dosage (M-A-N)', COL.dose.x, y + 4);
      doc.text('Timing',   COL.timing.x, y + 4);
      doc.text('Duration', COL.dur.x,    y + 4);
      doc.text('Qty',      COL.qty.x,    y + 4);
      y += 16;

      rx.items.forEach((item, idx) => {
        const rowH = item.instructions ? 34 : 22;

        // Alternate row shading
        if (idx % 2 === 1) {
          doc.rect(MARGIN, y, CONTENT_W, rowH).fill('#F8FAFC');
        }

        const ry = y + 5;
        doc.font('Helvetica').fontSize(8).fillColor(GREY_MID)
           .text(String(idx + 1), COL.no.x, ry);

        // Medicine name + generic
        doc.font('Helvetica-Bold').fontSize(9).fillColor(GREY_DARK)
           .text(item.medicineName, COL.name.x, ry, { width: COL.name.w });
        if (item.genericName) {
          doc.font('Helvetica').fontSize(7.5).fillColor(GREY_MID)
             .text(`(${item.genericName})`, COL.name.x, ry + 11, { width: COL.name.w });
        }

        doc.font('Helvetica').fontSize(8.5).fillColor(GREY_DARK)
           .text(formatDosage(item), COL.dose.x, ry, { width: COL.dose.w });

        doc.font('Helvetica').fontSize(8).fillColor(GREY_MID)
           .text(timingLabel(item.timing), COL.timing.x, ry, { width: COL.timing.w });

        doc.font('Helvetica').fontSize(8.5).fillColor(GREY_DARK)
           .text(item.durationLabel ?? (item.durationDays ? `${item.durationDays}d` : '–'),
                 COL.dur.x, ry, { width: COL.dur.w });

        doc.font('Helvetica').fontSize(8.5).fillColor(GREY_DARK)
           .text(item.quantity ? String(item.quantity) : '–', COL.qty.x, ry);

        if (item.instructions) {
          doc.font('Helvetica').fontSize(7.5).fillColor('#3B82F6')
             .text(`  ↳ ${item.instructions}`, COL.name.x, ry + 22, { width: CONTENT_W - 22 });
        }

        // Row border
        doc.moveTo(MARGIN, y + rowH).lineTo(PAGE_W - MARGIN, y + rowH)
           .strokeColor('#E2E8F0').lineWidth(0.3).stroke();

        y += rowH;
      });
    }

    y += 16;

    // ──────────────────────────────── ADVICE / NOTES ─────────────────────────
    if (rx.advice) {
      doc.font('Helvetica-Bold').fontSize(8).fillColor(GREY_MID).text('Advice', MARGIN, y);
      y += 12;
      doc.font('Helvetica').fontSize(9).fillColor(GREY_DARK)
         .text(rx.advice, MARGIN, y, { width: CONTENT_W });
      y += doc.heightOfString(rx.advice, { width: CONTENT_W }) + 12;
    }

    if (rx.followUpDate) {
      doc.font('Helvetica-Bold').fontSize(9).fillColor(BRAND_BLUE)
         .text(`Follow-up: ${new Date(rx.followUpDate).toLocaleDateString('en-IN')}`, MARGIN, y);
      if (rx.followUpNotes) {
        doc.font('Helvetica').fontSize(8).fillColor(GREY_MID)
           .text(rx.followUpNotes, MARGIN, y + 13, { width: CONTENT_W });
        y += 13;
      }
      y += 20;
    }

    // ──────────────────────────────── SIGNATURE ──────────────────────────────
    const sigX = PAGE_W - MARGIN - 150;
    const sigY = Math.max(y + 20, PAGE_H - 140);

    doc.moveTo(sigX, sigY).lineTo(sigX + 150, sigY)
       .strokeColor('#CBD5E1').lineWidth(0.5).stroke();
    doc.font('Helvetica-Bold').fontSize(9).fillColor(GREY_DARK)
       .text(`Dr. ${doctor.firstName} ${doctor.lastName}`, sigX, sigY + 4, { width: 150, align: 'center' });
    if (profile?.registrationNumber) {
      doc.font('Helvetica').fontSize(7.5).fillColor(GREY_MID)
         .text(`Reg. ${profile.registrationNumber}`, sigX, sigY + 16, { width: 150, align: 'center' });
    }

    // ──────────────────────────────── FOOTER ─────────────────────────────────
    doc.rect(0, PAGE_H - 22, PAGE_W, 22).fill('#1E3A5F');
    doc.font('Helvetica').fontSize(7.5).fillColor('#94A3B8')
       .text(
         `Generated by DrNexora  •  ${new Date().toLocaleString('en-IN')}  •  ${clinic.name}`,
         MARGIN, PAGE_H - 16, { width: CONTENT_W, align: 'center' },
       );

    doc.end();
  }
}
