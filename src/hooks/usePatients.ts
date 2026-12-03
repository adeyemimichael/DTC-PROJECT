import { useCallback, useState } from "react";
import { getSignedUrl } from "@/lib/utils/storage";
import type { VitalRecord } from "./useVitals";
import type { Appointment } from "@/lib/types/appointment";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PatientRecord {
  id: string;
  full_name?: string | null;
  email?: string | null;
  phone?: string | null;
  role?: string | null;
  avatar_url?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  address?: string | null;
  blood_group?: string | null;
  next_of_kin_name?: string | null;
  next_of_kin_phone?: string | null;
  next_of_kin_relationship?: string | null;
  passport_url?: string | null;
  status?: string | null;
  total_visits?: number;
  last_visit?: string | null;
  next_appointment?: string | null;
}

export interface PatientMedicalRecord {
  id: string;
  patient_id?: string | null;
  clinician_id?: string | null;
  category?: string | null;
  title?: string | null;
  details?: Record<string, unknown> | string | null;
  pdf_storage_path?: string | null;
  status?: string | null;
  created_at?: string | null;
  clinician?: {
    full_name?: string | null;
  } | null;
  signedUrl?: string | null;
}

export interface PatientUploadRecord {
  id: string;
  patient_id?: string | null;
  file_type?: string | null;
  category?: string | null;
  storage_path?: string | null;
  description?: string | null;
  created_at?: string | null;
  signedUrl?: string | null;
}

// ─── Helpers & Formatters ─────────────────────────────────────────────────────

export const getAgeFromDob = (dateOfBirth?: string | null): number | null => {
  if (!dateOfBirth) return null;

  const birthDate = new Date(dateOfBirth);
  if (Number.isNaN(birthDate.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }

  return age;
};

export const getPrimaryImage = (
  value: { avatar_url?: string | null; passport_url?: string | null } | null | undefined,
  fallback = "",
): string => {
  if (!value) return fallback;
  return value.avatar_url ?? value.passport_url ?? fallback;
};

export const formatPatientSince = (createdAt?: string | null): string => {
  if (!createdAt) return "Recently";

  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return "Recently";

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(date);
};

export const formatPatientStatus = (status?: string | null): string => {
  if (!status) return "No active condition recorded";

  switch (status) {
    case "active":
      return "Active patient";
    case "pending_payment":
      return "Pending payment";
    case "inactive":
      return "Inactive patient";
    default:
      return status;
  }
};

type StorageBucket = "avatars" | "passports" | "patient-uploads" | "medical-documents";

const resolveStoragePathUrl = async (
  value: string | null | undefined,
  bucket: StorageBucket,
): Promise<string | null> => {
  if (!value) return null;
  if (/^https?:\/\//.test(value)) return value;
  return getSignedUrl(bucket, value);
};

const resolvePatientMediaUrls = async (
  patient: PatientRecord,
): Promise<PatientRecord> => {
  const [avatarUrl, passportUrl] = await Promise.all([
    resolveStoragePathUrl(patient.avatar_url, "avatars"),
    resolveStoragePathUrl(patient.passport_url, "passports"),
  ]);

  return {
    ...patient,
    avatar_url: avatarUrl ?? patient.avatar_url ?? null,
    passport_url: passportUrl ?? patient.passport_url ?? null,
  };
};

async function fetchApiData<T>(url: string, fallbackError: string): Promise<T> {
  const response = await fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || fallbackError);
  }

  return result.data as T;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function usePatients() {
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientRecord | null>(null);
  const [vitals, setVitals] = useState<VitalRecord[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<PatientMedicalRecord[]>([]);
  const [patientUploads, setPatientUploads] = useState<PatientUploadRecord[]>([]);
  const [patientAppointments, setPatientAppointments] = useState<Appointment[]>([]);

  const [isLoadingPatients, setIsLoadingPatients] = useState<boolean>(true);
  const [isLoadingSelectedPatient, setIsLoadingSelectedPatient] = useState<boolean>(true);
  const [isLoadingVitals, setIsLoadingVitals] = useState<boolean>(false);
  const [isLoadingMedicalRecords, setIsLoadingMedicalRecords] = useState<boolean>(false);
  const [isLoadingPatientUploads, setIsLoadingPatientUploads] = useState<boolean>(false);
  const [isLoadingPatientAppointments, setIsLoadingPatientAppointments] = useState<boolean>(false);

  const [patientsError, setPatientsError] = useState<string | null>(null);
  const [selectedPatientError, setSelectedPatientError] = useState<string | null>(null);
  const [vitalsError, setVitalsError] = useState<string | null>(null);
  const [medicalRecordsError, setMedicalRecordsError] = useState<string | null>(null);
  const [patientUploadsError, setPatientUploadsError] = useState<string | null>(null);
  const [patientAppointmentsError, setPatientAppointmentsError] = useState<string | null>(null);

  const fetchPatients = useCallback(async () => {
    setIsLoadingPatients(true);
    setPatientsError(null);

    try {
      const data = await fetchApiData<PatientRecord[]>(
        "/api/patients",
        "Failed to fetch patients",
      );
      const patientList = Array.isArray(data) ? data : [];
      const resolvedPatients = await Promise.all(
        patientList.map(resolvePatientMediaUrls),
      );

      setPatients(resolvedPatients);
      return resolvedPatients;
    } catch (err: unknown) {
      setPatientsError(
        err instanceof Error ? err.message : "An error occurred while fetching patients",
      );
      setPatients([]);
      return [];
    } finally {
      setIsLoadingPatients(false);
    }
  }, []);

  const fetchPatientById = useCallback(async (patientId: string) => {
    if (!patientId) {
      setSelectedPatient(null);
      setSelectedPatientError(null);
      setIsLoadingSelectedPatient(false);
      return null;
    }

    setIsLoadingSelectedPatient(true);
    setSelectedPatientError(null);

    try {
      const rawPatient = await fetchApiData<PatientRecord | null>(
        `/api/patients?id=${encodeURIComponent(patientId)}`,
        "Failed to fetch patient",
      );
      const resolvedPatient = rawPatient
        ? await resolvePatientMediaUrls(rawPatient)
        : null;

      setSelectedPatient(resolvedPatient);
      return resolvedPatient;
    } catch (err: unknown) {
      setSelectedPatientError(
        err instanceof Error ? err.message : "An error occurred while fetching patient",
      );
      setSelectedPatient(null);
      return null;
    } finally {
      setIsLoadingSelectedPatient(false);
    }
  }, []);

  const fetchPatientVitals = useCallback(async (patientId: string) => {
    if (!patientId) {
      setVitals([]);
      setVitalsError(null);
      return [];
    }

    setIsLoadingVitals(true);
    setVitalsError(null);

    try {
      const data = await fetchApiData<VitalRecord[]>(
        `/api/patients/vitals?patient_id=${encodeURIComponent(patientId)}`,
        "Failed to fetch patient vitals",
      );
      const list = Array.isArray(data) ? data : [];
      setVitals(list);
      return list;
    } catch (err: unknown) {
      setVitalsError(
        err instanceof Error ? err.message : "An error occurred while fetching patient vitals",
      );
      setVitals([]);
      return [];
    } finally {
      setIsLoadingVitals(false);
    }
  }, []);

  const fetchPatientMedicalRecords = useCallback(async (patientId: string) => {
    if (!patientId) {
      setMedicalRecords([]);
      setMedicalRecordsError(null);
      return [];
    }

    setIsLoadingMedicalRecords(true);
    setMedicalRecordsError(null);

    try {
      const data = await fetchApiData<PatientMedicalRecord[]>(
        `/api/patients/medical-documents?patient_id=${encodeURIComponent(patientId)}`,
        "Failed to fetch patient medical records",
      );
      const list = Array.isArray(data) ? data : [];
      const recordsWithSignedUrl = await Promise.all(
        list.map(async (record) => ({
          ...record,
          signedUrl: await getSignedUrl("medical-documents", record.pdf_storage_path),
        })),
      );

      setMedicalRecords(recordsWithSignedUrl);
      return recordsWithSignedUrl;
    } catch (err: unknown) {
      setMedicalRecordsError(
        err instanceof Error
          ? err.message
          : "An error occurred while fetching patient medical records",
      );
      setMedicalRecords([]);
      return [];
    } finally {
      setIsLoadingMedicalRecords(false);
    }
  }, []);

  const fetchPatientUploads = useCallback(async (patientId: string) => {
    if (!patientId) {
      setPatientUploads([]);
      setPatientUploadsError(null);
      return [];
    }

    setIsLoadingPatientUploads(true);
    setPatientUploadsError(null);

    try {
      const data = await fetchApiData<PatientUploadRecord[]>(
        `/api/patients/uploads?patient_id=${encodeURIComponent(patientId)}`,
        "Failed to fetch patient uploads",
      );
      const list = Array.isArray(data) ? data : [];
      const uploadsWithSignedUrl = await Promise.all(
        list.map(async (upload) => ({
          ...upload,
          signedUrl: await getSignedUrl("patient-uploads", upload.storage_path),
        })),
      );

      setPatientUploads(uploadsWithSignedUrl);
      return uploadsWithSignedUrl;
    } catch (err: unknown) {
      setPatientUploadsError(
        err instanceof Error ? err.message : "An error occurred while fetching patient uploads",
      );
      setPatientUploads([]);
      return [];
    } finally {
      setIsLoadingPatientUploads(false);
    }
  }, []);

  const fetchPatientAppointments = useCallback(async (patientId: string) => {
    if (!patientId) {
      setPatientAppointments([]);
      setPatientAppointmentsError(null);
      return [];
    }

    setIsLoadingPatientAppointments(true);
    setPatientAppointmentsError(null);

    try {
      const data = await fetchApiData<Appointment[]>(
        `/api/appointments?patient_id=${encodeURIComponent(patientId)}`,
        "Failed to fetch patient appointments",
      );
      const list = Array.isArray(data) ? data : [];
      setPatientAppointments(list);
      return list;
    } catch (err: unknown) {
      setPatientAppointmentsError(
        err instanceof Error
          ? err.message
          : "An error occurred while fetching patient appointments",
      );
      setPatientAppointments([]);
      return [];
    } finally {
      setIsLoadingPatientAppointments(false);
    }
  }, []);

  const latestVital = vitals.length > 0 ? vitals[0] : null;
  const hasVitals = vitals.length > 0;

  return {
    patients,
    selectedPatient,
    vitals,
    medicalRecords,
    patientUploads,
    patientAppointments,
    latestVital,
    hasVitals,
    isLoadingPatients,
    isLoadingSelectedPatient,
    isLoadingVitals,
    isLoadingMedicalRecords,
    isLoadingPatientUploads,
    isLoadingPatientAppointments,
    patientsError,
    selectedPatientError,
    vitalsError,
    medicalRecordsError,
    patientUploadsError,
    patientAppointmentsError,
    fetchPatients,
    fetchPatientById,
    fetchPatientVitals,
    fetchPatientMedicalRecords,
    fetchPatientUploads,
    fetchPatientAppointments,
  };
}
