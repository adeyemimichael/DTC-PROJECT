"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Phone,
  Mail,
  MapPin,
  User,
  Users,
  Video,
  FileText,
  ExternalLink,
  CheckCircle2,
  Link2,
  Loader2,
  Activity,
  AlertTriangle,
  AlertCircle,
  CreditCard,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui";
import { useAppointments } from "@/hooks";
import { useAppointmentModals } from "@/context/AppointmentModalsContext";
import { usePatientDetailModals } from "@/context/PatientDetailModalsContext";
import { toDoctorAppointmentData } from "@/lib/utils/appointmentMapper";
import { getSignedUrl } from "@/lib/utils/storage";
import type { MedicalRecordItem } from "@/data/patientsData";

interface VitalRecord {
  id: string;
  recorded_at: string;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  heart_rate_bpm?: number;
  temperature_c?: number;
  weight_kg?: number;
  blood_sugar_mmol?: number;
}

interface MedicalDocument {
  id: string;
  title: string;
  category: string;
  created_at: string;
  pdf_storage_path: string;
  clinician?: { full_name: string };
}

interface PatientUploadRecord {
  id: string;
  description?: string | null;
  category?: string | null;
  file_type?: "image" | "audio" | "video" | "document" | string;
  storage_path: string;
  created_at: string;
}

function getStatusBadge(status: string) {
  switch (status) {
    case "pending_approval":
    case "pending":
      return (
        <span className="bg-[#fef3c7] text-[#d97706] text-xs font-semibold px-3 py-1.5 rounded-lg inline-block">
          Pending Approval
        </span>
      );
    case "confirmed":
      return (
        <span className="bg-[#e0e7ff] text-[#4f46e5] text-xs font-semibold px-3 py-1.5 rounded-lg inline-block">
          Confirmed
        </span>
      );
    case "completed":
      return (
        <span className="bg-[#e6f4ea] text-[#1e8e3e] text-xs font-semibold px-3 py-1.5 rounded-lg inline-block">
          Completed
        </span>
      );
    case "cancelled":
      return (
        <span className="bg-rose-100 text-rose-700 text-xs font-semibold px-3 py-1.5 rounded-lg inline-block">
          Cancelled
        </span>
      );
    case "declined":
      return (
        <span className="bg-gray-200 text-gray-700 text-xs font-semibold px-3 py-1.5 rounded-lg inline-block">
          Declined
        </span>
      );
    case "missed":
      return (
        <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1.5 rounded-lg inline-block">
          Missed
        </span>
      );
    default:
      return (
        <span className="bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg inline-block capitalize">
          {status.replace(/_/g, " ")}
        </span>
      );
  }
}

export default function DoctorAppointmentDetailsPage() {
  const params = useParams();
  const appointmentId = params?.id as string;

  const {
    selectedAppointment,
    isLoadingSelected,
    error: fetchError,
    fetchAppointmentById,
    approveAppointment,
    declineAppointment,
    cancelAppointment,
    rescheduleAppointment,
    completeAppointment,
    updateMeetingLink,
    markAsMissed,
  } = useAppointments({ autoFetch: false });

  const {
    openApproveModal,
    openReasonModal,
    openRescheduleModal,
    openCompleteModal,
  } = useAppointmentModals();
  const { openRecordViewer } = usePatientDetailModals();

  const [vitals, setVitals] = useState<VitalRecord[]>([]);
  const [documents, setDocuments] = useState<MedicalDocument[]>([]);
  const [patientUpload, setPatientUpload] =
    useState<PatientUploadRecord | null>(null);
  const [isLoadingVitals, setIsLoadingVitals] = useState(false);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [isLoadingPatientUpload, setIsLoadingPatientUpload] = useState(false);

  const [isEditingLink, setIsEditingLink] = useState(false);
  const [editLink, setEditLink] = useState("");
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);

  const refreshAppointment = useCallback(() => {
    if (appointmentId) {
      void fetchAppointmentById(appointmentId);
    }
  }, [appointmentId, fetchAppointmentById]);

  useEffect(() => {
    refreshAppointment();
  }, [refreshAppointment]);

  // Keep link input in sync with the loaded appointment
  useEffect(() => {
    if (selectedAppointment) {
      setEditLink(selectedAppointment.meeting_link || "");
    }
  }, [selectedAppointment]);

  // Load patient clinical context (vitals, medical records, attached upload)
  useEffect(() => {
    if (!selectedAppointment?.patient_id) return;

    let active = true;
    const patId = selectedAppointment.patient_id;
    const uploadId = selectedAppointment.patient_upload_id;

    setIsLoadingVitals(true);
    fetch(`/api/patients/vitals?patient_id=${patId}`)
      .then((r) => r.json())
      .then((res) => {
        if (active) setVitals(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setVitals([]);
      })
      .finally(() => {
        if (active) setIsLoadingVitals(false);
      });

    setIsLoadingDocs(true);
    fetch(`/api/patients/medical-documents?patient_id=${patId}`)
      .then((r) => r.json())
      .then((res) => {
        if (active) setDocuments(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setDocuments([]);
      })
      .finally(() => {
        if (active) setIsLoadingDocs(false);
      });

    if (uploadId) {
      setIsLoadingPatientUpload(true);
      fetch(`/api/patients/uploads?id=${uploadId}`)
        .then((r) => r.json())
        .then((res) => {
          if (active) setPatientUpload(res.data ?? null);
        })
        .catch(() => {
          if (active) setPatientUpload(null);
        })
        .finally(() => {
          if (active) setIsLoadingPatientUpload(false);
        });
    } else {
      setPatientUpload(null);
    }

    return () => {
      active = false;
    };
  }, [selectedAppointment?.patient_id, selectedAppointment?.patient_upload_id]);

  const appointmentData = useMemo(
    () =>
      selectedAppointment
        ? toDoctorAppointmentData(selectedAppointment)
        : null,
    [selectedAppointment],
  );

  async function handleSaveLink(e: React.FormEvent) {
    e.preventDefault();
    if (!editLink.trim() || !selectedAppointment) return;
    setIsSavingLink(true);
    const result = await updateMeetingLink(
      selectedAppointment.id,
      editLink.trim(),
    );
    setIsSavingLink(false);
    if (result.success) {
      setIsEditingLink(false);
      refreshAppointment();
    }
  }

  async function handleViewRecord(options: {
    id: string;
    bucket: string;
    storagePath: string;
    title: string;
    type: MedicalRecordItem["type"];
    date: string;
    details: string;
    author?: string;
    fileType?: MedicalRecordItem["fileType"];
  }) {
    setOpeningDocId(options.id);
    try {
      const signedUrl = await getSignedUrl(options.bucket, options.storagePath);
      openRecordViewer({
        id: options.id,
        title: options.title,
        type: options.type,
        date: options.date,
        details: options.details,
        author: options.author,
        fileType: options.fileType,
        fileUrl: signedUrl ?? undefined,
      });
    } finally {
      setOpeningDocId(null);
    }
  }

  // ── Loading / Error States ─────────────────────────────────────────────────

  if (isLoadingSelected && !selectedAppointment) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        <div>
          <Link
            href="/doctor/appointments"
            className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Appointments
          </Link>
        </div>
        <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-xs flex items-center justify-center min-h-[320px]">
          <div className="flex items-center gap-2.5 text-slate-500 text-sm font-medium">
            <Loader2 className="w-5 h-5 animate-spin text-[#0149ff]" />
            Loading appointment details...
          </div>
        </div>
      </div>
    );
  }

  if (!selectedAppointment || !appointmentData) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        <div>
          <Link
            href="/doctor/appointments"
            className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Appointments
          </Link>
        </div>
        <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-xs flex flex-col items-center justify-center min-h-[320px] text-center">
          <AlertCircle className="w-9 h-9 text-slate-400 mb-3" />
          <h2 className="text-lg font-semibold text-slate-900">
            Appointment not found
          </h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md">
            {fetchError ||
              "We couldn't find this appointment or you may not have permission to view it."}
          </p>
          <Link
            href="/doctor/appointments"
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0149ff] text-white text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Return to Appointments
          </Link>
        </div>
      </div>
    );
  }

  const pat = selectedAppointment.patient;
  const rawStatus = selectedAppointment.status;
  const isPending =
    rawStatus === "pending_approval" || rawStatus === "pending";
  const isConfirmed = rawStatus === "confirmed";
  const isCompleted = rawStatus === "completed";
  const isCancelledOrDeclined =
    rawStatus === "cancelled" || rawStatus === "declined";
  const meetUrl = selectedAppointment.meeting_link || undefined;
  const latestPayment = selectedAppointment.payments?.[0];

  const formattedDob = pat?.date_of_birth
    ? new Date(pat.date_of_birth).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-page-fade">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/doctor/appointments"
          className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Appointments
        </Link>

        {selectedAppointment.patient_id && (
          <Link
            href={`/doctor/patients/${selectedAppointment.patient_id}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0149ff] hover:underline"
          >
            Open Full Patient Profile
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Header & Patient Banner */}
      <div className="bg-white rounded-2xl p-6 lg:p-7 border border-slate-100 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl lg:text-3xl font-semibold text-gray-900 tracking-tight">
              Appointment Details
            </h1>
            <p className="text-sm font-medium text-gray-500 mt-1">
              {appointmentData.date} · {appointmentData.time}
            </p>
          </div>
          <div className="shrink-0">{getStatusBadge(rawStatus)}</div>
        </div>

        <div className="bg-[#f4f4f5] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative h-14 w-14 rounded-full overflow-hidden shrink-0 border border-gray-200 bg-gray-200">
              {appointmentData.avatar ? (
                <Image
                  src={appointmentData.avatar}
                  alt={appointmentData.patientName}
                  fill
                  className="object-cover"
                />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-500 select-none">
                  {appointmentData.patientName
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-gray-900 truncate">
                {appointmentData.patientName}
              </h2>
              <p className="text-sm font-medium text-gray-500 truncate mt-0.5">
                {appointmentData.age !== "—"
                  ? `${appointmentData.age} years`
                  : "Age —"}{" "}
                · {appointmentData.gender} · Blood: {appointmentData.bloodType}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-gray-600">
            <span className="bg-white px-3 py-1.5 rounded-lg border border-slate-200/70">
              Patient ID: {appointmentData.patientId}
            </span>
            {pat?.status && (
              <span className="bg-white px-3 py-1.5 rounded-lg border border-slate-200/70 capitalize">
                Account: {pat.status.replace(/_/g, " ")}
              </span>
            )}
          </div>
        </div>

        {/* Cancellation / Decline Reason Banner */}
        {isCancelledOrDeclined && (
          <div className="bg-rose-50 border border-rose-200/80 rounded-2xl p-4 space-y-1">
            <div className="flex items-center gap-2 text-rose-700 font-semibold text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                {rawStatus === "declined"
                  ? "Appointment Declined"
                  : "Appointment Cancelled"}
                {appointmentData.cancelledBy
                  ? ` by ${appointmentData.cancelledBy}`
                  : ""}
              </span>
            </div>
            <p className="text-sm text-gray-700 font-normal pl-6 leading-relaxed">
              {appointmentData.cancellationReason || "No reason specified."}
            </p>
          </div>
        )}
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left / Main Clinical Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Appointment Summary Grid */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-[#f4f4f5] rounded-2xl p-4 space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Time
                </span>
                <p className="text-base font-semibold text-gray-900">
                  {appointmentData.time}
                </p>
                <p className="text-xs font-medium text-gray-500">
                  {appointmentData.duration}
                </p>
              </div>

              <div className="bg-[#f4f4f5] rounded-2xl p-4 space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Format
                </span>
                <p className="text-base font-semibold text-gray-900">
                  {appointmentData.room}
                </p>
                <p className="text-xs font-medium text-gray-500">
                  {appointmentData.isVirtual ? "Video Link Ready" : "Online"}
                </p>
              </div>

              <div className="bg-[#f4f4f5] rounded-2xl p-4 space-y-1 sm:col-span-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block">
                  Service Type
                </span>
                <p className="text-base font-semibold text-gray-900 truncate">
                  {appointmentData.type}
                </p>
                {selectedAppointment.services?.price !== undefined && (
                  <p className="text-xs font-medium text-gray-500">
                    {selectedAppointment.services.currency || "NGN"}{" "}
                    {Number(selectedAppointment.services.price).toLocaleString()}
                  </p>
                )}
              </div>
            </div>

            {/* Reason for Visit */}
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-gray-900">
                Reason for Visit
              </h3>
              <div className="bg-[#f4f4f5] rounded-2xl p-4 text-sm font-medium text-gray-700 leading-relaxed">
                {appointmentData.reason}
              </div>
            </div>

            {/* Google Meet Link + Inline Update */}
            {(appointmentData.isVirtual ||
              appointmentData.type.toLowerCase().includes("telemedicine") ||
              isConfirmed ||
              isPending) && (
              <div className="bg-[#eff6ff] border border-[#bfdbfe] rounded-2xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-[#0149ff] text-white flex items-center justify-center shrink-0">
                      <Video className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                        Google Meet Link
                      </span>
                      {meetUrl ? (
                        <a
                          href={meetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-sans text-primary-blue truncate hover:underline flex items-center gap-1 mt-0.5"
                        >
                          <span className="truncate">{meetUrl}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-sm text-gray-500 font-medium mt-0.5 block">
                          {isPending
                            ? "Added upon approval"
                            : "No link added yet"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {meetUrl && (
                      <a
                        href={meetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 text-primary-blue font-semibold text-sm rounded-xl border border-primary-blue hover:bg-primary-blue/10 transition-colors text-center whitespace-nowrap"
                      >
                        Join Meeting
                      </a>
                    )}
                    {!isCompleted && (
                      <button
                        type="button"
                        onClick={() => setIsEditingLink((v) => !v)}
                        className="px-4 py-2.5 bg-[#0149ff] text-white font-semibold text-sm rounded-xl hover:opacity-90 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Link2 className="h-4 w-4" />
                        {meetUrl ? "Update Link" : "Add Link"}
                      </button>
                    )}
                  </div>
                </div>

                {isEditingLink && !isCompleted && (
                  <form
                    onSubmit={handleSaveLink}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1"
                  >
                    <input
                      required
                      type="url"
                      value={editLink}
                      onChange={(e) => setEditLink(e.target.value)}
                      placeholder="https://meet.google.com/xxx-xxxx-xxx"
                      className="flex-1 px-4 py-2.5 rounded-xl border border-[#bfdbfe] bg-white text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0149ff]/20 focus:border-[#0149ff] transition-all"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={isSavingLink || !editLink.trim()}
                        className="px-4 py-2.5 rounded-xl bg-[#0149ff] text-white font-semibold text-sm hover:opacity-90 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                      >
                        {isSavingLink && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        {isSavingLink ? "Saving..." : "Save"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingLink(false);
                          setEditLink(meetUrl || "");
                        }}
                        className="px-3 py-2.5 rounded-xl bg-white border border-[#bfdbfe] text-gray-600 font-semibold text-sm hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Completed Consultation Notes */}
            {isCompleted && (
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-gray-900">
                  Consultation Notes
                </h3>
                <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-2xl p-5 space-y-3">
                  <p className="text-sm font-medium text-gray-800 leading-relaxed italic">
                    &quot;
                    {appointmentData.consultationNotes ||
                      "No consultation notes recorded."}
                    &quot;
                  </p>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#16a34a]">
                    <User className="h-3.5 w-3.5" />
                    <span>
                      {appointmentData.doctorName || "Clinician"} ·{" "}
                      {appointmentData.completedDate || appointmentData.date}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Patient Upload Attached to Appointment */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-gray-600" />
              <h3 className="text-base font-semibold text-gray-900">
                Patient Upload for This Appointment
              </h3>
            </div>

            {isLoadingPatientUpload ? (
              <div className="flex items-center gap-2 text-slate-400 text-sm py-3">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading patient upload...
              </div>
            ) : !patientUpload ? (
              <p className="text-sm text-gray-400 py-1">
                No patient upload attached to this appointment.
              </p>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200/70 text-slate-600 shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {patientUpload.description || "Uploaded document"}
                      {patientUpload.category && (
                        <span className="ml-1.5 text-xs font-medium text-blue-600 capitalize">
                          {patientUpload.category.replace(/_/g, " ")}
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {new Date(patientUpload.created_at).toLocaleDateString(
                        "en-US",
                        {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        },
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={openingDocId === patientUpload.id}
                  onClick={() =>
                    handleViewRecord({
                      id: patientUpload.id,
                      bucket: "patient-uploads",
                      storagePath: patientUpload.storage_path,
                      title: patientUpload.description || "Patient Upload",
                      type: "Patient Upload",
                      date: new Date(
                        patientUpload.created_at,
                      ).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      }),
                      details:
                        patientUpload.description || "Uploaded by patient",
                      author: appointmentData.patientName,
                      fileType:
                        (patientUpload.file_type as MedicalRecordItem["fileType"]) ||
                        "document",
                    })
                  }
                  className="shrink-0 rounded-lg bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100 transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                >
                  {openingDocId === patientUpload.id && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  View
                </button>
              </div>
            )}
          </div>

          {/* Latest Vitals & Tracking History */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-5">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-rose-500" />
              <h3 className="text-base font-semibold text-gray-900">
                Patient Vital Signs
              </h3>
            </div>

            {isLoadingVitals ? (
              <div className="flex items-center gap-2 text-slate-400 text-sm py-3">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading vitals...
              </div>
            ) : vitals.length === 0 ? (
              <p className="text-sm text-gray-400 py-1">
                No vitals recorded yet.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(() => {
                    const latest = vitals[0];
                    const cards = [
                      {
                        label: "Blood Pressure",
                        value:
                          latest.blood_pressure_systolic &&
                          latest.blood_pressure_diastolic
                            ? `${latest.blood_pressure_systolic}/${latest.blood_pressure_diastolic}`
                            : "—",
                        unit: "mmHg",
                      },
                      {
                        label: "Heart Rate",
                        value: latest.heart_rate_bpm ?? "—",
                        unit: "bpm",
                      },
                      {
                        label: "Weight",
                        value: latest.weight_kg ?? "—",
                        unit: "kg",
                      },
                      {
                        label: "Blood Sugar",
                        value: latest.blood_sugar_mmol ?? "—",
                        unit: "mmol/L",
                      },
                    ];
                    return cards.map((card) => (
                      <div
                        key={card.label}
                        className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                      >
                        <div className="mb-2 flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          <span className="text-[11px] font-semibold text-emerald-600">
                            Recorded
                          </span>
                        </div>
                        <p className="text-lg font-semibold text-gray-900">
                          {String(card.value)}
                          <span className="ml-1 text-xs font-medium text-gray-500">
                            {card.unit}
                          </span>
                        </p>
                        <p className="mt-1 text-xs font-medium text-gray-500">
                          {card.label}
                        </p>
                      </div>
                    ));
                  })()}
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    <h4 className="text-sm font-semibold text-gray-900">
                      Vitals Tracking History
                    </h4>
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-slate-100">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-gray-500">
                        <tr>
                          <th className="px-3 py-2.5 font-semibold">Date</th>
                          <th className="px-3 py-2.5 font-semibold">Weight</th>
                          <th className="px-3 py-2.5 font-semibold">Temp</th>
                          <th className="px-3 py-2.5 font-semibold">HR</th>
                          <th className="px-3 py-2.5 font-semibold">BP</th>
                          <th className="px-3 py-2.5 font-semibold">Sugar</th>
                        </tr>
                      </thead>
                      <tbody>
                        {vitals.map((v, i) => (
                          <tr
                            key={v.id}
                            className={
                              i % 2 === 0 ? "bg-white" : "bg-slate-50/60"
                            }
                          >
                            <td className="px-3 py-2.5 font-medium text-gray-700 whitespace-nowrap">
                              {new Date(v.recorded_at).toLocaleDateString(
                                "en-US",
                                { month: "short", day: "numeric" },
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-gray-700">
                              {v.weight_kg ? `${v.weight_kg} kg` : "—"}
                            </td>
                            <td className="px-3 py-2.5 text-gray-700">
                              {v.temperature_c ? `${v.temperature_c}°C` : "—"}
                            </td>
                            <td className="px-3 py-2.5 text-gray-700">
                              {v.heart_rate_bpm
                                ? `${v.heart_rate_bpm} bpm`
                                : "—"}
                            </td>
                            <td className="px-3 py-2.5 text-gray-700">
                              {v.blood_pressure_systolic &&
                              v.blood_pressure_diastolic
                                ? `${v.blood_pressure_systolic}/${v.blood_pressure_diastolic}`
                                : "—"}
                            </td>
                            <td className="px-3 py-2.5 text-gray-700">
                              {v.blood_sugar_mmol
                                ? `${v.blood_sugar_mmol} mmol`
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Medical Records */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-gray-600" />
              <h3 className="text-base font-semibold text-gray-900">
                Medical Records
              </h3>
            </div>

            {isLoadingDocs ? (
              <div className="flex items-center gap-2 text-slate-400 text-sm py-3">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading records...
              </div>
            ) : documents.length === 0 ? (
              <p className="text-sm text-gray-400 py-1">
                No medical documents uploaded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 shrink-0">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-900">
                          {doc.title}
                          <span className="ml-1.5 text-xs font-medium text-blue-600 capitalize">
                            {doc.category.replace(/_/g, " ")}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {new Date(doc.created_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                          {doc.clinician?.full_name
                            ? ` · ${doc.clinician.full_name}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={openingDocId === doc.id || !doc.pdf_storage_path}
                      onClick={() =>
                        handleViewRecord({
                          id: doc.id,
                          bucket: "medical-documents",
                          storagePath: doc.pdf_storage_path,
                          title: doc.title,
                          type: "Clinical Note",
                          date: new Date(doc.created_at).toLocaleDateString(
                            "en-US",
                            {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            },
                          ),
                          details: doc.category.replace(/_/g, " "),
                          author: doc.clinician?.full_name || "Clinical team",
                          fileType: "document",
                        })
                      }
                      className="shrink-0 rounded-lg bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100 transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                      {openingDocId === doc.id && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      View
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right / Patient Info & Decision Column */}
        <aside className="space-y-6 lg:sticky lg:top-24">
          {/* Doctor Actions Panel */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary-red" />
              <h3 className="text-base font-semibold text-gray-900">
                Appointment Actions
              </h3>
            </div>

            {isPending && (
              <>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Review the patient&apos;s reason for visit, vitals, and
                  profile before confirming or declining this request.
                </p>
                <div className="space-y-2.5 pt-1">
                  <Button
                    onClick={() =>
                      openApproveModal(
                        appointmentData,
                        approveAppointment,
                        refreshAppointment,
                      )
                    }
                    className="btn-primary w-full py-3.5 rounded-xl font-semibold text-sm cursor-pointer shadow-xs text-center inline-flex items-center justify-center"
                  >
                    Approve Appointment
                  </Button>
                  <button
                    type="button"
                    onClick={() =>
                      openReasonModal(
                        appointmentData,
                        declineAppointment,
                        { mode: "decline" },
                        refreshAppointment,
                      )
                    }
                    className="w-full py-3.5 rounded-xl bg-[#f3f4f6] text-gray-700 font-semibold text-sm hover:bg-gray-200 transition-colors cursor-pointer"
                  >
                    Decline Request
                  </button>
                </div>
              </>
            )}

            {isConfirmed && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() =>
                    openCompleteModal(
                      appointmentData,
                      completeAppointment,
                      refreshAppointment,
                    )
                  }
                  className="w-full py-3.5 rounded-xl bg-[#0149ff] text-white font-semibold text-sm hover:opacity-90 transition-all cursor-pointer shadow-xs text-center"
                >
                  Complete Appointment
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openReasonModal(
                        appointmentData,
                        (id) => markAsMissed(id),
                        { mode: "noshow" },
                        refreshAppointment,
                      )
                    }
                    className="py-3 rounded-xl bg-[#e7eeff] text-[#0149ff] font-semibold text-sm hover:bg-secondary-blue transition-colors cursor-pointer text-center"
                  >
                    No-Show
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openReasonModal(
                        appointmentData,
                        cancelAppointment,
                        { mode: "cancel" },
                        refreshAppointment,
                      )
                    }
                    className="py-3 rounded-xl bg-rose-50 text-rose-600 font-semibold text-sm hover:bg-rose-100 transition-colors cursor-pointer text-center"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {isCancelledOrDeclined && (
              <button
                type="button"
                onClick={() =>
                  openRescheduleModal(
                    appointmentData,
                    rescheduleAppointment,
                    refreshAppointment,
                  )
                }
                className="w-full py-3.5 rounded-xl bg-[#0149ff] text-white font-semibold text-sm hover:opacity-90 transition-all cursor-pointer shadow-xs text-center"
              >
                Reschedule Appointment
              </button>
            )}

            {(isCompleted || rawStatus === "missed") && (
              <p className="text-sm text-slate-500">
                This appointment is marked as{" "}
                <span className="font-semibold text-slate-700 capitalize">
                  {rawStatus}
                </span>
                .
              </p>
            )}
          </div>

          {/* Patient Contact & Additional Information */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
            <h3 className="text-base font-semibold text-gray-900">
              Patient Information
            </h3>

            <div className="space-y-3 text-sm text-gray-700">
              <div className="flex items-start gap-3">
                <Phone className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                <div>
                  <span className="text-xs text-gray-400 block">Phone</span>
                  <span className="font-medium">{appointmentData.phone}</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <span className="text-xs text-gray-400 block">Email</span>
                  <span className="font-medium break-all">
                    {appointmentData.email}
                  </span>
                </div>
              </div>

              {formattedDob && (
                <div className="flex items-start gap-3">
                  <Calendar className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-xs text-gray-400 block">
                      Date of Birth
                    </span>
                    <span className="font-medium">
                      {formattedDob} ({appointmentData.age} yrs)
                    </span>
                  </div>
                </div>
              )}

              {pat?.address && (
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-xs text-gray-400 block">Address</span>
                    <span className="font-medium">{pat.address}</span>
                  </div>
                </div>
              )}

              {(pat?.next_of_kin_name || pat?.next_of_kin_phone) && (
                <div className="pt-3 border-t border-slate-100 flex items-start gap-3">
                  <Users className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-xs text-gray-400 block">
                      Next of Kin
                      {pat.next_of_kin_relationship
                        ? ` (${pat.next_of_kin_relationship})`
                        : ""}
                    </span>
                    <span className="font-medium block">
                      {pat.next_of_kin_name || "—"}
                    </span>
                    {pat.next_of_kin_phone && (
                      <span className="text-xs text-gray-500">
                        {pat.next_of_kin_phone}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Payment Summary (if available) */}
          {latestPayment && (
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-slate-500" />
                <h3 className="text-base font-semibold text-gray-900">
                  Payment Status
                </h3>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Amount</span>
                <span className="font-semibold text-gray-900">
                  {selectedAppointment.services?.currency || "NGN"}{" "}
                  {Number(latestPayment.amount).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Status</span>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                    latestPayment.status === "success"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {latestPayment.status}
                </span>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
