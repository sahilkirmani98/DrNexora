// src/features/prescription/services/api.ts
import type {
  ApiResponse,
  PaginatedResponse,
  Medicine,
  PrescriptionTemplate,
  PrescriptionHistoryEntry,
  SavePrescriptionPayload,
  SavePrescriptionResponse,
  Doctor,
  Patient,
} from '../types';

// ─── BASE CLIENT ──────────────────────────────────────────────────────────────

const API_BASE = (import.meta.env?.VITE_API_URL as string | undefined) ?? '/api/v1';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function getAuthHeaders(): Record<string, string> {
  // Import dynamically to avoid circular dep with authStore
  const raw = localStorage.getItem('nexora_access_token');
  return raw ? { Authorization: `Bearer ${raw}` } : {};
}

async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as Record<string, string>;
    throw new ApiError(
      response.status,
      body['message'] ?? `Request failed with status ${response.status}`,
      body['code'],
    );
  }

  if (response.status === 204) {
    return { data: undefined as unknown as T, success: true };
  }

  return response.json() as Promise<ApiResponse<T>>;
}

// ─── MEDICINE ENDPOINTS ───────────────────────────────────────────────────────

export const medicineApi = {
  list: (): Promise<ApiResponse<PaginatedResponse<Medicine>>> =>
    request<PaginatedResponse<Medicine>>('/medicines'),

  favorites: (): Promise<ApiResponse<Medicine[]>> =>
    request<Medicine[]>('/medicines/favorites'),

  recents: (limit = 10): Promise<ApiResponse<Medicine[]>> =>
    request<Medicine[]>(`/medicines/recent?limit=${limit}`),

  search: (query: string): Promise<ApiResponse<Medicine[]>> =>
    request<Medicine[]>(`/medicines/search?q=${encodeURIComponent(query)}`),

  detail: (id: string): Promise<ApiResponse<Medicine>> =>
    request<Medicine>(`/medicines/${id}`),

  toggleFavorite: (
    id: string,
  ): Promise<ApiResponse<{ medicineId: string; isFavorite: boolean }>> =>
    request(`/medicines/${id}/favorite`, { method: 'POST' }),

  dosagePresets: (): Promise<ApiResponse<DosagePresetResponse[]>> =>
    request<DosagePresetResponse[]>('/medicines/dosage-presets'),
};

export interface DosagePresetResponse {
  id: string;
  label: string;
  morningDose: number;
  afternoonDose: number;
  nightDose: number;
  dosageNotation: string;
  timing: string;
  durationOptions: number[];
  defaultDuration: number | null;
}

// ─── PRESCRIPTION ENDPOINTS ───────────────────────────────────────────────────

export const prescriptionApi = {
  /**
   * Create a new prescription (POST).
   * Used for the very first save when no serverId exists yet.
   */
  save: (
    payload: SavePrescriptionPayload,
  ): Promise<ApiResponse<SavePrescriptionResponse>> =>
    request<SavePrescriptionResponse>('/prescriptions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  /**
   * Update an existing prescription (PATCH).
   * Used for all saves after the first (when serverId is known).
   */
  update: (
    id: string,
    payload: Partial<SavePrescriptionPayload>,
  ): Promise<ApiResponse<SavePrescriptionResponse>> =>
    request<SavePrescriptionResponse>(`/prescriptions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  /**
   * Smart draft save:
   * - If serverId is provided → PATCH /prescriptions/:id
   * - If no serverId          → POST  /prescriptions (creates new record)
   *
   * This prevents the autosave duplication bug where every autosave
   * fired after the first would create a new prescription row.
   */
  saveDraft: (
    payload: SavePrescriptionPayload,
    serverId?: string | null,
  ): Promise<ApiResponse<SavePrescriptionResponse>> =>
    serverId
      ? request<SavePrescriptionResponse>(`/prescriptions/${serverId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      : request<SavePrescriptionResponse>('/prescriptions', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),

  history: (patientId: string): Promise<ApiResponse<PrescriptionHistoryEntry[]>> =>
    request<PrescriptionHistoryEntry[]>(`/prescriptions/history/${patientId}`),

  detail: (id: string): Promise<ApiResponse<SavePrescriptionResponse>> =>
    request<SavePrescriptionResponse>(`/prescriptions/${id}`),

  finalize: (id: string): Promise<ApiResponse<SavePrescriptionResponse>> =>
    request<SavePrescriptionResponse>(`/prescriptions/${id}/finalize`, {
      method: 'POST',
    }),

  /** Returns the authenticated URL for PDF download. */
  downloadPdfUrl: (id: string): string => {
    const token = localStorage.getItem('nexora_access_token') ?? '';
    return `${API_BASE}/prescriptions/${id}/pdf?token=${encodeURIComponent(token)}`;
  },
};

// ─── TEMPLATE ENDPOINTS ───────────────────────────────────────────────────────

export const templateApi = {
  list: (): Promise<ApiResponse<PrescriptionTemplate[]>> =>
    request<PrescriptionTemplate[]>('/prescription-templates'),
};

// ─── PATIENT / DOCTOR ENDPOINTS ───────────────────────────────────────────────

export const patientApi = {
  detail: (id: string): Promise<ApiResponse<Patient>> =>
    request<Patient>(`/patients/${id}`),
};

export const doctorApi = {
  me: (): Promise<ApiResponse<Doctor>> => request<Doctor>('/auth/me'),
};
