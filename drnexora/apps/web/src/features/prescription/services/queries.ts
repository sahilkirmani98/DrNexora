// src/features/prescription/services/queries.ts
import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
  type UseMutationOptions,
} from '@tanstack/react-query';
import {
  medicineApi,
  prescriptionApi,
  templateApi,
  patientApi,
  doctorApi,
} from './api';
import { usePrescriptionStore } from '../store';
import { QUERY_KEYS, RECENT_MEDICINES_LIMIT } from '../constants';
import type {
  Medicine,
  PrescriptionTemplate,
  PrescriptionHistoryEntry,
  SavePrescriptionPayload,
  SavePrescriptionResponse,
  Doctor,
  Patient,
  PaginatedResponse,
  ApiResponse,
} from '../types';

// ─── MEDICINE QUERIES ─────────────────────────────────────────────────────────

export function useMedicinesQuery(
  options?: Omit<UseQueryOptions<ApiResponse<PaginatedResponse<Medicine>>>, 'queryKey' | 'queryFn'>,
) {
  return useQuery({
    queryKey: QUERY_KEYS.medicines.list(),
    queryFn: medicineApi.list,
    staleTime: 5 * 60 * 1000,
    ...options,
  });
}

export function useFavoriteMedicinesQuery(
  options?: Omit<UseQueryOptions<ApiResponse<Medicine[]>>, 'queryKey' | 'queryFn'>,
) {
  return useQuery({
    queryKey: QUERY_KEYS.medicines.favorites(),
    queryFn: medicineApi.favorites,
    staleTime: 2 * 60 * 1000,
    ...options,
  });
}

export function useRecentMedicinesQuery(
  options?: Omit<UseQueryOptions<ApiResponse<Medicine[]>>, 'queryKey' | 'queryFn'>,
) {
  return useQuery({
    queryKey: QUERY_KEYS.medicines.recents(),
    queryFn: () => medicineApi.recents(RECENT_MEDICINES_LIMIT),
    staleTime: 60 * 1000,
    ...options,
  });
}

export function useMedicineSearchQuery(
  query: string,
  options?: Omit<UseQueryOptions<ApiResponse<Medicine[]>>, 'queryKey' | 'queryFn'>,
) {
  return useQuery({
    queryKey: QUERY_KEYS.medicines.search(query),
    queryFn: () => medicineApi.search(query),
    enabled: query.trim().length > 0,
    staleTime: 30 * 1000,
    ...options,
  });
}

// ─── TEMPLATE QUERIES ─────────────────────────────────────────────────────────

export function useTemplatesQuery(
  options?: Omit<UseQueryOptions<ApiResponse<PrescriptionTemplate[]>>, 'queryKey' | 'queryFn'>,
) {
  return useQuery({
    queryKey: QUERY_KEYS.templates.list(),
    queryFn: templateApi.list,
    staleTime: 10 * 60 * 1000,
    ...options,
  });
}

// ─── PRESCRIPTION HISTORY QUERY ───────────────────────────────────────────────

export function usePrescriptionHistoryQuery(
  patientId: string,
  options?: Omit<UseQueryOptions<ApiResponse<PrescriptionHistoryEntry[]>>, 'queryKey' | 'queryFn'>,
) {
  return useQuery({
    queryKey: QUERY_KEYS.prescriptions.list(),
    queryFn: () => prescriptionApi.history(patientId),
    enabled: Boolean(patientId),
    staleTime: 60 * 1000,
    ...options,
  });
}

// ─── PATIENT / DOCTOR QUERIES ─────────────────────────────────────────────────

export function usePatientQuery(
  id: string,
  options?: Omit<UseQueryOptions<ApiResponse<Patient>>, 'queryKey' | 'queryFn'>,
) {
  return useQuery({
    queryKey: QUERY_KEYS.patient.detail(id),
    queryFn: () => patientApi.detail(id),
    enabled: Boolean(id),
    staleTime: 5 * 60 * 1000,
    ...options,
  });
}

export function useDoctorMeQuery(
  options?: Omit<UseQueryOptions<ApiResponse<Doctor>>, 'queryKey' | 'queryFn'>,
) {
  return useQuery({
    queryKey: QUERY_KEYS.doctor.detail('me'),
    queryFn: doctorApi.me,
    staleTime: 10 * 60 * 1000,
    ...options,
  });
}

// ─── PRESCRIPTION MUTATIONS ───────────────────────────────────────────────────

export function useSavePrescriptionMutation(
  options?: Omit<
    UseMutationOptions<ApiResponse<SavePrescriptionResponse>, Error, SavePrescriptionPayload>,
    'mutationFn'
  >,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: prescriptionApi.save,
    onSuccess: (data, _variables, context) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.prescriptions.list() });
      options?.onSuccess?.(data, _variables, context);
    },
    ...options,
  });
}

/**
 * useSaveDraftMutation — autosave-aware mutation.
 *
 * BUG FIX (P1-01): reads serverId from the Zustand prescription store.
 * - First save (serverId = null): POST /prescriptions → creates record, returns id
 * - Subsequent saves (serverId set): PATCH /prescriptions/:id → updates same record
 *
 * This prevents a new prescription row being created on every autosave tick.
 *
 * The onSuccess callback in useAutosave.ts calls store.setServerId(data.data.id)
 * to persist the returned ID after the first POST.
 */
export function useSaveDraftMutation(
  options?: Omit<
    UseMutationOptions<ApiResponse<SavePrescriptionResponse>, Error, SavePrescriptionPayload>,
    'mutationFn'
  >,
) {
  // Read serverId from store at call time — this hook re-renders when store changes
  const serverId = usePrescriptionStore((s) => s.serverId);

  return useMutation({
    mutationFn: (payload: SavePrescriptionPayload) =>
      prescriptionApi.saveDraft(payload, serverId),
    ...options,
  });
}
