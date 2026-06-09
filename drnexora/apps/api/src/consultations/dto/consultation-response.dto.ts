// src/consultations/dto/consultation-response.dto.ts
import type { PrescriptionResponse } from '../../prescriptions/dto/prescription-response.dto';
import type { DosagePresetResponse } from '../../medicines/dto/medicine-response.dto';

/**
 * Full consultation session payload sent to the frontend
 * on page load / session creation.
 *
 * The frontend DrNexoraPrescriptionEngine reads:
 *   - prescription (the current draft)
 *   - dosagePresets (for the MedicinePanel footer)
 */
export interface ConsultationSessionResponse {
  prescription: PrescriptionResponse;
  dosagePresets: DosagePresetResponse[];
}
