// src/features/prescription/hooks/useAutosave.ts
import { useEffect, useRef } from 'react';
import { usePrescriptionStore, selectConsultationDraft } from '../store';
import { useSaveDraftMutation } from '../services/queries';
import { AUTOSAVE_DEBOUNCE_MS } from '../constants';
import { PrescriptionStatus } from '../types';

/**
 * useAutosave — debounced prescription autosave with POST/PATCH routing.
 *
 * BUG FIX (P1-01):
 *
 * Previous behaviour:
 *   Every autosave fired POST /prescriptions, creating a NEW prescription row
 *   even after the first one was already saved. A 5-minute session would produce
 *   dozens of duplicate draft records in the database.
 *
 * Fixed behaviour:
 *   - First autosave: POST /prescriptions → server returns id
 *   - store.setServerId(id) called in onSuccess → serverId persisted in Zustand
 *   - All subsequent autosaves: PATCH /prescriptions/:id → updates same record
 *
 * useSaveDraftMutation reads serverId from the Zustand store at call time.
 * prescriptionApi.saveDraft(payload, serverId) routes POST vs PATCH accordingly.
 */
export function useAutosave(patientId: string, doctorId: string) {
  const items        = usePrescriptionStore((s) => s.items);
  const rxNumber     = usePrescriptionStore((s) => s.rxNumber);
  const isDirty      = usePrescriptionStore((s) => s.isDirty);
  const finalized    = usePrescriptionStore((s) => s.finalized);
  const consultation = usePrescriptionStore(selectConsultationDraft);
  const markSaved    = usePrescriptionStore((s) => s.markSaved);
  const setServerId  = usePrescriptionStore((s) => s.setServerId);

  const { mutate: saveDraft } = useSaveDraftMutation({
    onSuccess: (response) => {
      // Capture server-assigned ID from first POST response.
      // On subsequent PATCHes the same ID comes back — idempotent to call setServerId again.
      const returnedId = response?.data?.id;
      if (returnedId) {
        setServerId(returnedId);
      }
      markSaved();
    },
    // Autosave failures are silent — don't crash the UI.
    // The user sees the isDirty indicator remain if save fails.
    onError: (_error) => {
      // Could add a non-intrusive toast here in the future
    },
  });

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Don't autosave if clean or already finalized
    if (!isDirty || finalized) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      saveDraft({
        rxNumber,
        patientId,
        doctorId,
        status: PrescriptionStatus.DRAFT,
        // Strip local-only `id` field (client-generated UUID) before sending to server.
        // The server manages its own IDs.
        items: items.map(({ id: _id, ...rest }) => rest),
        consultation,
      });
    }, AUTOSAVE_DEBOUNCE_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isDirty, finalized, items, consultation, rxNumber, patientId, doctorId, saveDraft]);
}
