import type { AppointmentData } from "@/components/common/AppointmentDetailsModal";
import type { Appointment } from "@/lib/types/appointment";

export function formatAppointmentTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatAppointmentDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatAppointmentDuration(minutes?: number): string {
  return minutes ? `${minutes} min` : "30 min";
}

/**
 * Maps the API Appointment row to the display shape consumed by the
 * doctor appointment views and shared action modals.
 */
export function toDoctorAppointmentData(apt: Appointment): AppointmentData {
  const p = (apt as any).patient || (apt as any).profiles;
  const patientName = p?.full_name ?? "Patient";
  const patientAge = p?.date_of_birth
    ? Math.floor(
        (new Date().getTime() - new Date(p.date_of_birth).getTime()) /
          (1000 * 60 * 60 * 24 * 365.25),
      )
    : undefined;
  const avatarUrl =
    p?.passport_signed_url ??
    `https://ui-avatars.com/api/?name=${encodeURIComponent(patientName)}&background=f4f4f5&color=374151&size=80`;

  const isPending =
    apt.status === "pending_approval" || apt.status === "pending";

  const displayStatus: AppointmentData["status"] =
    apt.status === "completed"
      ? "completed"
      : apt.status === "cancelled"
        ? "cancelled"
        : apt.status === "declined"
          ? "declined"
          : isPending
            ? "pending"
            : apt.status === "confirmed"
              ? "in_progress"
              : "upcoming";

  return {
    id: apt.id,
    patientName,
    age: patientAge ?? "—",
    gender: p?.gender ?? "—",
    bloodType: p?.blood_group ?? "—",
    avatar: avatarUrl,
    date: formatAppointmentDate(apt.scheduled_at),
    time: formatAppointmentTime(apt.scheduled_at),
    duration: formatAppointmentDuration(apt.services?.duration_minutes),
    room: "Virtual",
    patientUploadId: apt.patient_upload_id ?? undefined,
    isVirtual: Boolean(apt.meeting_link),
    meetLink: apt.meeting_link ?? undefined,
    defaultMeetingLink: apt.clinician?.default_meeting_link ?? undefined,
    type: apt.services?.name ?? "Consultation",
    patientId: apt.patient_id
      ? apt.patient_id.slice(0, 8).toUpperCase()
      : "PATIENT",
    rawPatientId: apt.patient_id,
    reason: apt.reason ?? "—",
    phone: p?.phone ?? "—",
    email: p?.email ?? "—",
    status: displayStatus,
    rawStatus: apt.status,
    cancellationReason: apt.cancellation_reason ?? undefined,
    cancelledBy: apt.cancelled_by ?? undefined,
    scheduledAt: apt.scheduled_at,
    consultationNotes: apt.completion_note ?? undefined,
    doctorName: apt.clinician?.full_name ?? "Dr. Stephen Adeyemi",
    completedDate:
      apt.status === "completed"
        ? formatAppointmentDate(apt.updated_at ?? apt.scheduled_at)
        : undefined,
  };
}

/**
 * Maps the API Appointment row to the patient-facing AppointmentData shape
 * used on patient appointment views and the cancel modal.
 */
export function toPatientAppointmentData(apt: Appointment): AppointmentData {
  const clinicianName = apt.clinician?.full_name ?? "Assigned Clinician";
  const isPending =
    apt.status === "pending_approval" || apt.status === "pending";

  const displayStatus: AppointmentData["status"] =
    apt.status === "completed"
      ? "completed"
      : apt.status === "cancelled"
        ? "cancelled"
        : apt.status === "declined"
          ? "declined"
          : isPending
            ? "pending"
            : apt.status === "confirmed"
              ? "in_progress"
              : "upcoming";

  return {
    id: apt.id,
    patientName: clinicianName,
    age: "—",
    gender: "—",
    bloodType: "—",
    avatar: apt.clinician?.full_name
      ? `https://ui-avatars.com/api/?name=${encodeURIComponent(clinicianName)}&background=f4f4f5&color=374151&size=96`
      : "",
    date: formatAppointmentDate(apt.scheduled_at),
    time: formatAppointmentTime(apt.scheduled_at),
    duration: formatAppointmentDuration(apt.services?.duration_minutes ?? apt.services?.duration),
    room: "Virtual",
    patientUploadId: apt.patient_upload_id ?? undefined,
    isVirtual: Boolean(apt.meeting_link),
    meetLink: apt.meeting_link ?? undefined,
    type: apt.services?.name ?? "Consultation",
    patientId: apt.patient_id
      ? apt.patient_id.slice(0, 8).toUpperCase()
      : "PATIENT",
    rawPatientId: apt.patient_id,
    reason: apt.reason ?? "—",
    phone: apt.clinician?.phone ?? "—",
    email: apt.clinician?.email ?? "—",
    status: displayStatus,
    rawStatus: apt.status,
    cancellationReason: apt.cancellation_reason ?? undefined,
    cancelledBy: apt.cancelled_by ?? undefined,
    scheduledAt: apt.scheduled_at,
    consultationNotes: apt.completion_note ?? undefined,
    doctorName: clinicianName,
    completedDate:
      apt.status === "completed"
        ? formatAppointmentDate(apt.updated_at ?? apt.scheduled_at)
        : undefined,
  };
}
