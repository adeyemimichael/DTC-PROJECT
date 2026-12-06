"use client";

import { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { BookAppointmentModal } from "@/components/common/BookAppointmentModal";
import { AppointmentReasonModal } from "@/components/common/AppointmentReasonModal";
import type { AppointmentReasonMode } from "@/components/common/AppointmentReasonModal";
import { AppointmentDetailsModal } from "@/components/common/AppointmentDetailsModal";
import { ChangePasswordModal } from "@/components/common/ChangePasswordModal";
import { DeleteAccountModal } from "@/components/common/DeleteAccountModal";
import { InitialVitalsModal } from "@/components/common/InitialVitalsModal";
import { MedicalDocumentViewerModal } from "@/components/common/MedicalDocumentViewerModal";
import { RecordViewerModal } from "@/components/common/RecordViewerModal";
import type { MedicalRecordItem } from "@/data/patientsData";
import { AppointmentModalsContext } from "@/context/AppointmentModalsContext";
import type { AppointmentModalsApi, ReasonModalConfig } from "@/context/AppointmentModalsContext";
import { UserSettingsModalsContext } from "@/context/UserSettingsModalsContext";
import type { UserSettingsModalsApi } from "@/context/UserSettingsModalsContext";
import { UserMedicalModalsContext } from "@/context/UserMedicalModalsContext";
import type { UserMedicalModalsApi } from "@/context/UserMedicalModalsContext";
import {
  patientNavigationConfig,
  defaultPatientUser,
} from "@/config/navigationConfig";
import type { AppointmentData } from "@/components/common/AppointmentDetailsModal";
import type { MedicalDocument } from "@/hooks";
import { useVitals } from "@/src/hooks/useVitals";

export default function UserDashboardLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // ── Booking modal ──────────────────────────────────────────────────────────
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  // ── Reason modal (user-side cancel only; require reason = false) ───────────
  const [reasonAppointment, setReasonAppointment] = useState<AppointmentData | null>(null);
  const [reasonOnConfirm, setReasonOnConfirm] = useState<
    ((id: string, reason: string) => Promise<{ success: boolean }>) | null
  >(null);
  const [reasonOnDone, setReasonOnDone] = useState<(() => void) | null>(null);
  const [reasonConfig, setReasonConfig] = useState<ReasonModalConfig>({ mode: 'cancel' });

  const closeReasonModal = () => {
    setReasonAppointment(null);
    setReasonOnConfirm(null);
    setReasonOnDone(null);
  };

  // ── Details modal (patient read-only view) 
  const [detailsAppointment, setDetailsAppointment] = useState<AppointmentData | null>(null);
  const [detailsCallbacks, setDetailsCallbacks] = useState<(() => void) | null>(null);

  // Booking, cancel and details are used on the user side. The rest are noops.
  const modalsApi: AppointmentModalsApi = {
    openBookingModal: () => setIsBookingOpen(true),
    openDetailsModal: (appointment, callbacks) => {
      setDetailsAppointment(appointment);
      // Only the refresh callback matters for the read-only patient view.
      setDetailsCallbacks(() => callbacks.onAppointmentUpdated ?? null);
    },
    openApproveModal: () => {},
    openReasonModal: (appointment, onConfirm, config, onDone) => {
      setReasonAppointment(appointment);
      setReasonOnConfirm(() => onConfirm);
      setReasonConfig(config);
      setReasonOnDone(() => onDone ?? null);
    },
    openRescheduleModal: () => {},
    openCompleteModal:   () => {},
  };


  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const settingsApi: UserSettingsModalsApi = {
    openChangePasswordModal: () => setIsPasswordModalOpen(true),
    openDeleteAccountModal:  () => setIsDeleteModalOpen(true),
  };


  const { createVital } = useVitals();
  const [isVitalsModalOpen, setIsVitalsModalOpen] = useState(false);
  const [viewingDocument, setViewingDocument] = useState<MedicalDocument | null>(null);
  const [viewingUpload, setViewingUpload] = useState<MedicalRecordItem | null>(null);

  const medicalApi: UserMedicalModalsApi = {
    openVitalsModal:    () => setIsVitalsModalOpen(true),
    openDocumentViewer: (doc) => setViewingDocument(doc),
    openUploadViewer:   (record) => setViewingUpload(record),
  };

  return (
    <AppointmentModalsContext.Provider value={modalsApi}>
      <UserSettingsModalsContext.Provider value={settingsApi}>
        <UserMedicalModalsContext.Provider value={medicalApi}>
          <div className="min-h-screen bg-slate-100 font-sans overflow-x-hidden">
            <Sidebar
              config={patientNavigationConfig}
              user={defaultPatientUser}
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

          {/* ── Global Modals ── */}

          <BookAppointmentModal
            isOpen={isBookingOpen}
            onClose={() => setIsBookingOpen(false)}
          />

          {/* Cancel modal — user side, reason optional, entity = "Doctor" */}
          <AppointmentReasonModal
            isOpen={reasonAppointment !== null}
            onClose={closeReasonModal}
            mode={reasonConfig.mode}
            appointment={reasonAppointment}
            onConfirm={reasonOnConfirm ?? (async () => ({ success: false }))}
            onAppointmentUpdated={reasonOnDone ?? undefined}
            requireReason={reasonConfig.requireReason}
            entityLabel={reasonConfig.entityLabel}
            warningText={reasonConfig.warningText}
          />

          {/* Appointment details — patient view (no doctor management actions) */}
          <AppointmentDetailsModal
            isOpen={detailsAppointment !== null}
            onClose={() => {
              setDetailsAppointment(null);
              setDetailsCallbacks(null);
            }}
            appointment={detailsAppointment}
            variant="patient"
            onAppointmentUpdated={detailsCallbacks ?? undefined}
          />

          {/* Settings modals */}
          <ChangePasswordModal
            isOpen={isPasswordModalOpen}
            onClose={() => setIsPasswordModalOpen(false)}
          />

          <DeleteAccountModal
            isOpen={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
          />

          {/* Medical modals */}
          <InitialVitalsModal
            isOpen={isVitalsModalOpen}
            onClose={() => setIsVitalsModalOpen(false)}
            onSubmitVitals={createVital}
          />

          <MedicalDocumentViewerModal
            isOpen={viewingDocument !== null}
            onClose={() => setViewingDocument(null)}
            document={viewingDocument}
          />

          <RecordViewerModal
            isOpen={viewingUpload !== null}
            onClose={() => setViewingUpload(null)}
            record={viewingUpload}
          />
        </UserMedicalModalsContext.Provider>
      </UserSettingsModalsContext.Provider>
    </AppointmentModalsContext.Provider>
  );
}
