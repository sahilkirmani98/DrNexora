import { useCallback } from "react";
import { usePrescriptionStore, selectConsultationDraft } from "../store";
import { useSavePrescriptionMutation } from "../services/queries";
import { PrescriptionStatus } from "../types";

interface UseFinalizePrescriptionResult {
  finalize: () => void;
  isFinalizing: boolean;
  isError: boolean;
}

export function useFinalizePrescription(
  patientId: string,
  doctorId: string
): UseFinalizePrescriptionResult {
  const rxNumber     = usePrescriptionStore((s) => s.rxNumber);
  const items        = usePrescriptionStore((s) => s.items);
  const consultation = usePrescriptionStore(selectConsultationDraft);
  const setRxStatus  = usePrescriptionStore((s) => s.setRxStatus);
  const setFinalized = usePrescriptionStore((s) => s.setFinalized);
  const setServerId  = usePrescriptionStore((s) => s.setServerId);
  const setActiveTab = usePrescriptionStore((s) => s.setActiveTab);
  const markSaved    = usePrescriptionStore((s) => s.markSaved);

  const { mutate: savePrescription, isPending, isError } = useSavePrescriptionMutation({
    onSuccess: (response) => {
      // Capture the server-assigned prescription ID for PDF download
      if (response?.data?.id) {
        setServerId(response.data.id);
      }
      setRxStatus(PrescriptionStatus.FINAL);
      setFinalized(true);
      setActiveTab("preview");
      markSaved();
    },
  });

  const finalize = useCallback(() => {
    savePrescription({
      rxNumber,
      patientId,
      doctorId,
      status: PrescriptionStatus.FINAL,
      items: items.map(({ id: _id, ...rest }) => rest),
      consultation,
    });
  }, [rxNumber, patientId, doctorId, items, consultation, savePrescription]);

  return {
    finalize,
    isFinalizing: isPending,
    isError,
  };
}
