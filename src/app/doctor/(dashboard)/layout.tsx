"use client";

import { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { BookAppointmentModal } from "@/components/common/BookAppointmentModal";
import { ApproveAppointmentModal } from "@/components/common/ApproveAppointmentModal";
import { AppointmentReasonModal } from "@/components/common/AppointmentReasonModal";
import type { AppointmentReasonMode } from "@/components/common/AppointmentReasonModal";
import { RescheduleAppointmentModal } from "@/components/common/RescheduleAppointmentModal";
import { CompleteAppointmentModal } from "@/components/common/CompleteAppointmentModal";
import { AppointmentDetailsModal } from "@/components/common/AppointmentDetailsModal";
import { ServiceModal } from "@/components/common/ServiceModal";
import { AvailabilityScheduleModal } from "@/components/common/AvailabilityScheduleModal";
import { ChangePasswordModal } from "@/components/common/ChangePasswordModal";
import { AddMedicalNoteModal } from "@/components/common/AddMedicalNoteModal";
import { MessagePatientModal } from "@/components/common/MessagePatientModal";
import { RecordViewerModal } from "@/components/common/RecordViewerModal";
import { AppointmentModalsContext } from "@/context/AppointmentModalsContext";
import type {
  AppointmentModalsApi,
  DetailsModalCallbacks,
  ReasonModalConfig,
} from "@/context/AppointmentModalsContext";
import { DoctorSettingsModalsContext } from "@/context/DoctorSettingsModalsContext";
import type { DoctorSettingsModalsApi } from "@/context/DoctorSettingsModalsContext";
import { PatientDetailModalsContext } from "@/context/PatientDetailModalsContext";
import type { PatientDetailModalsApi } from "@/context/PatientDetailModalsContext";
import {
  doctorNavigationConfig,
  defaultDoctorUser,
} from "@/config/navigationConfig";
import type { AppointmentData } from "@/components/common/AppointmentDetailsModal";
import type { Service, ServiceInput } from "@/hooks/useServices";
import type { DayAvailability } from "@/hooks/useDoctorAvailability";
import type { MedicalRecordItem } from "@/data/patientsData";
import { getSignedUrl } from "@/lib/utils/storage";

/** Reusable state holder for a single callback-based action modal. */
function useActionModal<TAction extends (...args: any[]) => any>() {
  const [appointment, setAppointment] = useState<AppointmentData | null>(null);
  const [action, setAction] = useState<TAction | null>(null);
  const [onUpdated, setOnUpdated] = useState<(() => void) | null>(null);

  const open = (apt: AppointmentData, actionCb: TAction, updatedCb?: () => void) => {
    setAppointment(apt);
    setAction(() => actionCb);
    setOnUpdated(() => updatedCb ?? null);
  };
  const close = () => {
    setAppointment(null);
    setAction(null);
    setOnUpdated(null);
  };

  return { appointment, action, onUpdated: onUpdated ?? undefined, isOpen: appointment !== null, open, close };
}

export default function DoctorDashboardLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // ── Booking modal ──────────────────────────────────────────────────────────
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  // ── Appointment action modals ──────────────────────────────────────────────
  const approve = useActionModal<(id: string, link: string) => Promise<{ success: boolean }>>();
  const reason = useActionModal<(id: string, r: string) => Promise<{ success: boolean }>>();
  const reschedule = useActionModal<(id: string, scheduledAt: string) => Promise<{ success: boolean }>>();
  const complete = useActionModal<(id: string, note: string, noteId?: string) => Promise<{ success: boolean }>>();

  // reason modal also needs its config (mode, requireReason, entityLabel, warningText)
  const [reasonConfig, setReasonConfig] = useState<ReasonModalConfig>({ mode: 'decline' });

  // ── Details modal ──────────────────────────────────────────────────────────
  const [detailsAppointment, setDetailsAppointment] = useState<AppointmentData | null>(null);
  const [detailsCallbacks, setDetailsCallbacks] = useState<DetailsModalCallbacks | null>(null);

  const openDetailsModal = (appointment: AppointmentData, callbacks: DetailsModalCallbacks) => {
    setDetailsAppointment(appointment);
    setDetailsCallbacks(callbacks);
  };  const closeDetailsModal = () => {
    setDetailsAppointment(null);
    setDetailsCallbacks(null);
  };

  // ── Context API ────────────────────────────────────────────────────────────
  const modalsApi: AppointmentModalsApi = {
    openBookingModal: () => setIsBookingOpen(true),
    openDetailsModal,
    openApproveModal: approve.open,
    openReasonModal: (appointment, onConfirm, config, onDone) => {
      setReasonConfig(config);
      reason.open(appointment, onConfirm, onDone);
    },
    openRescheduleModal: reschedule.open,
    openCompleteModal: complete.open,
  };

  // ── Doctor settings modals ──
  const [serviceEditing, setServiceEditing] = useState<Service | null>(null);
  const [serviceOnSave, setServiceOnSave] = useState<
    ((service: Service | null, payload: ServiceInput) => Promise<{ success: boolean; error?: string }>) | null
  >(null);
  const [serviceOnDelete, setServiceOnDelete] = useState<
    ((id: string) => Promise<{ success: boolean; error?: string }>) | null
  >(null);
  const [scheduleInitial, setScheduleInitial] = useState<DayAvailability[]>([]);
  const [scheduleOnSave, setScheduleOnSave] = useState<
    ((availability: DayAvailability[]) => Promise<{ success: boolean }>) | null
  >(null);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  const settingsApi: DoctorSettingsModalsApi = {
    openServiceModal: (service, onSave, onDelete) => {
      setServiceEditing(service);
      setServiceOnSave(() => onSave);
      setServiceOnDelete(() => onDelete);
    },
    openScheduleModal: (availability, onSave) => {
      setScheduleInitial(availability);
      setScheduleOnSave(() => onSave);
    },
    openChangePasswordModal: () => setIsPasswordModalOpen(true),
  };

  // ── Patient detail modals ──
  const [addNotePatientId, setAddNotePatientId] = useState('');
  const [addNotePatientName, setAddNotePatientName] = useState('');
  const [addNoteOnSaved, setAddNoteOnSaved] = useState<(() => void) | null>(null);
  const [messagePatientName, setMessagePatientName] = useState('');
  const [messagePatientAvatar, setMessagePatientAvatar] = useState<string | undefined>(undefined);
  const [viewingRecord, setViewingRecord] = useState<MedicalRecordItem | null>(null);

  /** Shared: resolve a Supabase storage path to a signed URL then open RecordViewerModal. */
  async function openDocumentViewer(storagePath: string, title: string, category?: string) {
    // Determine bucket from path prefix or category
    const bucket = storagePath.startsWith('medical-documents') || (category && category !== 'general')
      ? 'medical-documents'
      : 'patient-uploads';
    const url = await getSignedUrl(bucket, storagePath);
    setViewingRecord({
      id: storagePath,
      title: title || 'Medical document',
      type: (category as MedicalRecordItem['type']) ?? 'Clinical Note',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      details: '',
      fileUrl: url ?? undefined,
    });
  }

  const patientDetailApi: PatientDetailModalsApi = {
    openAddNoteModal: (patientId, patientName, onSaved) => {
      setAddNotePatientId(patientId);
      setAddNotePatientName(patientName);
      setAddNoteOnSaved(() => onSaved ?? null);
    },
    openMessageModal: (patientName, patientAvatar) => {
      setMessagePatientName(patientName);
      setMessagePatientAvatar(patientAvatar);
    },
    openRecordViewer: (record) => setViewingRecord(record),
  };

  return (
    <AppointmentModalsContext.Provider value={modalsApi}>
      <DoctorSettingsModalsContext.Provider value={settingsApi}>
        <PatientDetailModalsContext.Provider value={patientDetailApi}>
          <div className="min-h-screen bg-slate-100 font-sans overflow-x-hidden">
            <Sidebar
              config={doctorNavigationConfig}
              user={defaultDoctorUser}
              isMobileOpen={isSidebarOpen}
              onClose={() => setIsSidebarOpen(false)}
            />
            <div className="md:pl-64 flex flex-col min-h-screen pt-16 lg:pt-20">
              <DashboardHeader onMenuToggle={() => setIsSidebarOpen(true)} />
              <main className="flex-1 overflow-y-auto p-4 lg:p-8 animate-page-fade">
                {children}
              </main>
            </div>
          </div>

          {/* ── Global Modals (outside overflow wrapper) ── */}

          <BookAppointmentModal
            isOpen={isBookingOpen}
            onClose={() => setIsBookingOpen(false)}
          />

          <AppointmentDetailsModal
            isOpen={detailsAppointment !== null}
            onClose={closeDetailsModal}
            appointment={detailsAppointment}
            onUpdateAppointment={
              detailsCallbacks?.onUpdateAppointment ??
              ((updated) => setDetailsAppointment(updated))
            }
            onOpenApprove={detailsCallbacks?.onOpenApprove}
            onOpenDecline={detailsCallbacks?.onOpenDecline}
            onOpenCancel={detailsCallbacks?.onOpenCancel}
            onOpenReschedule={detailsCallbacks?.onOpenReschedule}
            onOpenComplete={detailsCallbacks?.onOpenComplete}
            onOpenNoShow={detailsCallbacks?.onOpenNoShow}
            onViewDocument={detailsCallbacks?.onViewDocument ?? openDocumentViewer}
            onUpdateMeetingLink={detailsCallbacks?.onUpdateMeetingLink}
            onAppointmentUpdated={detailsCallbacks?.onAppointmentUpdated}
          />

          <ApproveAppointmentModal
            isOpen={approve.isOpen}
            onClose={approve.close}
            appointment={approve.appointment}
            onApprove={approve.action ?? (async () => ({ success: false }))}
            onAppointmentUpdated={approve.onUpdated}
          />

          {/* Single component handles decline, cancel, and no-show */}
          <AppointmentReasonModal
            isOpen={reason.isOpen}
            onClose={reason.close}
            mode={reasonConfig.mode}
            appointment={reason.appointment}
            onConfirm={reason.action ?? (async () => ({ success: false }))}
            onAppointmentUpdated={reason.onUpdated}
            requireReason={reasonConfig.requireReason}
            entityLabel={reasonConfig.entityLabel}
            warningText={reasonConfig.warningText}
          />

          <RescheduleAppointmentModal
            isOpen={reschedule.isOpen}
            onClose={reschedule.close}
            appointment={reschedule.appointment}
            onReschedule={reschedule.action ?? (async () => ({ success: false }))}
            onAppointmentUpdated={reschedule.onUpdated}
          />

          <CompleteAppointmentModal
            isOpen={complete.isOpen}
            onClose={complete.close}
            appointment={complete.appointment}
            onComplete={complete.action ?? (async () => ({ success: false }))}
            onAppointmentUpdated={complete.onUpdated}
          />

          {/* Doctor settings modals */}
          <ServiceModal
            isOpen={serviceEditing !== null || serviceOnSave !== null}
            onClose={() => { setServiceEditing(null); setServiceOnSave(null); setServiceOnDelete(null); }}
            editingService={serviceEditing}
            onSave={serviceOnSave ?? (async () => ({ success: false }))}
            onDelete={serviceOnDelete ?? (async () => ({ success: false }))}
          />

          <AvailabilityScheduleModal
            isOpen={scheduleOnSave !== null}
            onClose={() => setScheduleOnSave(null)}
            initialAvailability={scheduleInitial}
            onSave={scheduleOnSave ?? (async () => ({ success: false }))}
          />

          <ChangePasswordModal
            isOpen={isPasswordModalOpen}
            onClose={() => setIsPasswordModalOpen(false)}
          />

          {/* Patient detail modals */}
          <AddMedicalNoteModal
            isOpen={addNotePatientId !== ''}
            onClose={() => { setAddNotePatientId(''); setAddNotePatientName(''); setAddNoteOnSaved(null); }}
            patientId={addNotePatientId}
            patientName={addNotePatientName}
            onSaved={addNoteOnSaved ?? undefined}
          />

          <MessagePatientModal
            isOpen={messagePatientName !== ''}
            onClose={() => { setMessagePatientName(''); setMessagePatientAvatar(undefined); }}
            patientName={messagePatientName}
            patientAvatar={messagePatientAvatar}
          />

          <RecordViewerModal
            isOpen={viewingRecord !== null}
            onClose={() => setViewingRecord(null)}
            record={viewingRecord}
          />
        </PatientDetailModalsContext.Provider>
      </DoctorSettingsModalsContext.Provider>
    </AppointmentModalsContext.Provider>
  );
}
