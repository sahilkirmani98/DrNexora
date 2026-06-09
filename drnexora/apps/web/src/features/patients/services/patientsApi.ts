// src/features/patients/services/patientsApi.ts
import { apiClient } from '../../../lib/apiClient';

export interface Patient {
  id: string;
  uhid: string;
  firstName: string;
  lastName: string;
  age: number | null;
  gender: string;
  bloodGroup: string;
  phone: string | null;
  chronicConditions: string[];
  allergies: string[];
  createdAt: string;
}

export interface CreatePatientPayload {
  firstName: string;
  lastName: string;
  gender: string;
  bloodGroup: string;
  age?: number;
  phone?: string;
  email?: string;
  allergies?: string[];
  chronicConditions?: string[];
}

export interface PatientsListResponse {
  patients: Patient[];
  total: number;
  limit: number;
  offset: number;
  query: string;
}

export async function fetchPatients(
  q?: string,
  offset = 0,
): Promise<PatientsListResponse> {
  const params = new URLSearchParams({ limit: '25', offset: String(offset) });
  if (q) params.set('q', q);
  const { data } = await apiClient.get<PatientsListResponse>(
    `/patients?${params.toString()}`,
  );
  return data;
}

export async function createPatient(
  payload: CreatePatientPayload,
): Promise<Patient> {
  const { data } = await apiClient.post<Patient>('/patients', payload);
  return data;
}
