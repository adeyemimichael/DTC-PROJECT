"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  User,
  Video,
  FileText,
  ExternalLink,
  CheckCircle2,
  Loader2,
  Activity,
  AlertTriangle,
  AlertCircle,
  CreditCard,
  RefreshCw,
  Stethoscope,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui";
import { useAppointments, categoryLabel, type MedicalDocument } from "@/hooks";
import { useAppointmentModals } from "@/context/AppointmentModalsContext";
import { useUserMedicalModals } from "@/context/UserMedicalModalsContext";
import { toPatientAppointmentData } from "@/lib/utils/appointmentMapper";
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
    case "pending_payment":
      return (
        <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1.5 rounded-lg inline-block">
          Pending Payment
        </span>
      );
    case "pending_approval":
    case "pending":
      return (
        <span className="bg-[#fef3c7] text-[#d97706] text-xs font-semibold px-3 py-1.5 rounded-lg inline-block">
          Awaiting Approval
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

export default function PatientAppointmentDetailsPage() {
  const params = useParams();
  const appointmentId = params?.id as string;

  const {
    selectedAppointment,
    isLoadingSelected,
    error: fetchError,
    fetchAppointmentById,
    cancelAppointment,
  } = useAppointments({ autoFetch: false });

  const { openReasonModal } = useAppointmentModals();
  const { openDocumentViewer, openUploadViewer } = useUserMedicalModals();

  const [vitals, setVitals] = useState<VitalRecord[]>([]);
  const [documents, setDocuments] = useState<MedicalDocument[]>([]);
  const [patientUpload, setPatientUpload] =
    useState<PatientUploadRecord | null>(null);
  const [isLoadingVitals, setIsLoadingVitals] = useState(false);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [isLoadingPatientUpload, setIsLoadingPatientUpload] = useState(false);
  const [openingUploadId, setOpeningUploadId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const refreshAppointment = useCallback(() => {
    if (appointmentId) {
      void fetchAppointmentById(appointmentId);
    }
  }, [appointmentId, fetchAppointmentById]);

  useEffect(() => {
    refreshAppointment();
  }, [refreshAppointment]);

  // Load patient's vitals, medical records, and attached upload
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
        ? toPatientAppointmentData(selectedAppointment)
        : null,
    [selectedAppointment],
  );

  async function handleCancel(id: string, reason: string) {
    return await cancelAppointment(id, reason.trim() || undefined);
  }

  async function handleVerifyPayment() {
    if (!selectedAppointment) return;
    const latestPayment =
      selectedAppointment.payments?.[selectedAppointment.payments.length - 1] ||
      selectedAppointment.payments?.[0];
    const reference = latestPayment?.paystack_reference;

    if (!reference) {
      toast.error(
        "No payment reference found. Please click Pay Now to initiate payment.",
      );
      return;
    }

    setActionLoading("verify");
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Payment not completed or verified yet.");
      }

      toast.success(
        "Payment verified! Your appointment has been submitted for approval.",
      );
      refreshAppointment();
    } catch (err: any) {
      toast.error(
        err.message ||
          "Payment not verified yet. Please click Pay Now to complete payment.",
      );
    } finally {
      setActionLoading(null);
    }
  }

  async function handlePayNow() {
    if (!selectedAppointment) return;
    setActionLoading("pay");
    try {
      const res = await fetch("/api/payments/reinitialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointment_id: selectedAppointment.id }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to initialize payment.");
      }

      if (data.authorization_url) {
        window.location.href = data.authorization_url;
      } else {
        throw new Error("No payment URL returned.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to initialize payment.");
      setActionLoading(null);
    }
  }

  async function handleViewPatientUpload(upload: PatientUploadRecord) {
    setOpeningUploadId(upload.id);
    try {
      const signedUrl = await getSignedUrl(
        "patient-uploads",
        upload.storage_path,
      );
      openUploadViewer({
        id: upload.id,
        title: upload.description || "Uploaded document",
        type: "Patient Upload",
        date: new Date(upload.created_at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        details: upload.description || "Uploaded by you",
        author: "You",
        fileType:
          (upload.file_type as MedicalRecordItem["fileType"]) || "document",
        fileUrl: signedUrl ?? undefined,
      });
    } finally {
      setOpeningUploadId(null);
    }
  }

  // ── Loading / Error States ─────────────────────────────────────────────────

  if (isLoadingSelected && !selectedAppointment) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        <div>
          <Link
            href="/user/appointments"
            className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Appointments
          </Link>
        </div>
        <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-xs flex items-center justify-center min-h-[320px]">
          <div className="flex items-center gap-2.5 text-slate-500 text-sm font-medium">
            <Loader2 className="w-5 h-5 animate-spin text-primary-blue" />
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
            href="/user/appointments"
            className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Appointments
          </Link>
        </div>
        <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-xs flex flex-col items-center justify-center min-h-[320px] text-center">
          <AlertCircle className="w-9 h-9 text-slate-400 mb-3" />
          <h2 className="text-lg font-semibold text-primary-deepblue">
            Appointment not found
          </h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md">
            {fetchError ||
              "We couldn't find this appointment or you may not have permission to view it."}
          </p>
          <Link
            href="/user/appointments"
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-blue text-white text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Return to Appointments
          </Link>
        </div>
      </div>
    );
  }

  const rawStatus = selectedAppointment.status;
  const isPendingPayment = rawStatus === "pending_payment";
  const isCompleted = rawStatus === "completed";
  const isCancelledOrDeclined =
    rawStatus === "cancelled" || rawStatus === "declined";
  const isPast =
    ["completed", "cancelled", "declined", "missed"].includes(rawStatus) ||
    new Date(selectedAppointment.scheduled_at).getTime() < Date.now();
  const meetUrl = selectedAppointment.meeting_link || undefined;
  const latestPayment =
    selectedAppointment.payments?.[selectedAppointment.payments.length - 1] ||
    selectedAppointment.payments?.[0];

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-page-fade">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/user/appointments"
          className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Appointments
        </Link>
      </div>

      {/* Header & Clinician Banner */}
      <div className="bg-white rounded-2xl p-6 lg:p-7 border border-slate-100 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-primary-deepblue tracking-tight">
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
                  alt={appointmentData.doctorName || "Clinician"}
                  fill
                  className="object-cover"
                />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-500 select-none">
                  <Stethoscope className="w-6 h-6" />
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-gray-900 truncate">
                {appointmentData.doctorName}
              </h2>
              <p className="text-sm font-medium text-gray-500 truncate mt-0.5">
                {selectedAppointment.clinician?.specialty
                  ? `${selectedAppointment.clinician.specialty} · `
                  : ""}
                {appointmentData.type}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-gray-600">
            <span className="bg-white px-3 py-1.5 rounded-lg border border-slate-200/70">
              Patient ID: {appointmentData.patientId}
            </span>
          </div>
        </div>

        {/* Pending Payment Banner */}
        {isPendingPayment && (
          <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-900">
              <p className="font-semibold">Payment required to submit request</p>
              <p className="text-amber-800/90 mt-0.5">
                Complete your consultation payment using Pay Now, or click Verify
                Payment if you have already completed the transfer/card payment.
              </p>
            </div>
          </div>
        )}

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
        {/* Left / Main Details Column */}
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
                  {appointmentData.isVirtual && !isPendingPayment
                    ? "Video Link Ready"
                    : "Telehealth"}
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

            {/* Telehealth Video Call Link (Read-only for patient) */}
            {meetUrl && !isPendingPayment && (
              <div className="bg-[#eff6ff] border border-[#bfdbfe] rounded-2xl p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-[#0149ff] text-white flex items-center justify-center shrink-0">
                      <Video className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                        Google Meet Link
                      </span>
                      <a
                        href={meetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-sans text-primary-blue truncate hover:underline flex items-center gap-1 mt-0.5"
                      >
                        <span className="truncate">{meetUrl}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    </div>
                  </div>

                  <a
                    href={meetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 bg-[#0149ff] text-white font-semibold text-sm rounded-xl hover:opacity-90 transition-opacity text-center whitespace-nowrap shrink-0"
                  >
                    Join Meeting
                  </a>
                </div>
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
                      {appointmentData.doctorName || "Your clinician"} ·{" "}
                      {appointmentData.completedDate || appointmentData.date}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Uploaded Document Attached to This Appointment */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-gray-600" />
              <h3 className="text-base font-semibold text-gray-900">
                Your Attachment for This Appointment
              </h3>
            </div>

            {isLoadingPatientUpload ? (
              <div className="flex items-center gap-2 text-slate-400 text-sm py-3">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading attachment...
              </div>
            ) : !patientUpload ? (
              <p className="text-sm text-gray-400 py-1">
                No file attached to this appointment.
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
                  disabled={openingUploadId === patientUpload.id}
                  onClick={() => handleViewPatientUpload(patientUpload)}
                  className="shrink-0 rounded-lg bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100 transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                >
                  {openingUploadId === patientUpload.id && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  View
                </button>
              </div>
            )}
          </div>

          {/* Latest Vitals & Tracking History */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-rose-500" />
                <h3 className="text-base font-semibold text-gray-900">
                  Your Vital Signs
                </h3>
              </div>
              <Link
                href="/user/medical-info"
                className="text-xs font-semibold text-primary-blue hover:underline"
              >
                Manage in Medical Info
              </Link>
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
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-gray-600" />
                <h3 className="text-base font-semibold text-gray-900">
                  Medical Records
                </h3>
              </div>
              <Link
                href="/user/medical-info"
                className="text-xs font-semibold text-primary-blue hover:underline"
              >
                View all records
              </Link>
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
                          {doc.title || "Medical document"}
                          <span className="ml-1.5 text-xs font-medium text-blue-600">
                            {categoryLabel(doc.category)}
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
                      onClick={() => openDocumentViewer(doc)}
                      className="shrink-0 rounded-lg bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      View
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right / Actions & Summary Column */}
        <aside className="space-y-6 lg:sticky lg:top-24">
          {/* Patient Actions Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
            <h3 className="text-base font-semibold text-gray-900">
              Appointment Actions
            </h3>

            {!isPast ? (
              <div className="space-y-2.5">
                {isPendingPayment && (
                  <>
                    <Button
                      variant="primary"
                      size="md"
                      disabled={actionLoading === "pay"}
                      onClick={handlePayNow}
                      className="btn-primary w-full py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs"
                    >
                      {actionLoading === "pay" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CreditCard className="w-4 h-4" />
                      )}
                      Pay Now
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      disabled={actionLoading === "verify"}
                      onClick={handleVerifyPayment}
                      className="w-full py-3 rounded-xl bg-blue-50 text-primary-blue hover:bg-blue-100 border-0 text-sm font-semibold inline-flex items-center justify-center gap-2"
                    >
                      {actionLoading === "verify" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                      Verify Payment
                    </Button>
                  </>
                )}

                {meetUrl && !isPendingPayment && (
                  <a
                    href={meetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 rounded-xl bg-[#0149ff] text-white font-semibold text-sm hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2"
                  >
                    <Video className="w-4 h-4" />
                    Join Telehealth Call
                  </a>
                )}

                <Button
                  variant="danger"
                  size="md"
                  onClick={() =>
                    openReasonModal(
                      appointmentData,
                      handleCancel,
                      {
                        mode: "cancel",
                        requireReason: false,
                        entityLabel: "Doctor",
                        warningText:
                          "Cancelling this appointment will notify the clinic and release your booked time slot.",
                      },
                      refreshAppointment,
                    )
                  }
                  className="w-full py-3 rounded-xl bg-secondary-lightred text-primary-red border-0 hover:bg-red-100 text-sm font-semibold"
                >
                  Cancel Appointment
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-slate-500">
                  This appointment is marked as{" "}
                  <span className="font-semibold text-slate-700 capitalize">
                    {rawStatus.replace(/_/g, " ")}
                  </span>
                  .
                </p>
                <Link
                  href="/user/appointments"
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-sm font-semibold inline-flex items-center justify-center transition-colors"
                >
                  All Appointments
                </Link>
              </div>
            )}
          </div>

          {/* Clinician Summary */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-slate-500" />
              <h3 className="text-base font-semibold text-gray-900">
                Clinician
              </h3>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {appointmentData.doctorName}
              </p>
              {selectedAppointment.clinician?.specialty && (
                <p className="text-xs text-gray-500 mt-0.5">
                  {selectedAppointment.clinician.specialty}
                </p>
              )}
            </div>
          </div>

          {/* Payment Summary */}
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
