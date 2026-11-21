"use client";

import { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { BookAppointmentModal } from "@/components/common/BookAppointmentModal";
import { CancelAppointmentModal } from "@/components/common/CancelAppointmentModal";
import { ChangePasswordModal } from "@/components/common/ChangePasswordModal";
import { DeleteAccountModal } from "@/components/common/DeleteAccountModal";
import { BookingContext } from "@/context/BookingContext";
import {
  AppointmentModalsContext,
  type AppointmentModalsApi,
} from "@/context/AppointmentModalsContext";
import {
  UserSettingsModalsContext,
  type UserSettingsModalsApi,
} from "@/context/UserSettingsModalsContext";
import {
  patientNavigationConfig,
  defaultPatientUser,
} from "@/config/navigationConfig";
import type { AppointmentData } from "@/components/common/AppointmentDetailsModal";

export default function UserDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  // Cancel modal state — lifted to layout level so the user appointments
  // page and NextAppointmentCard both open the same single modal instance.
  const [cancelAppointment, setCancelAppointment] =
    useState<AppointmentData | null>(null);
  const [onCancelCallback, setOnCancelCallback] = useState<
    ((id: string, reason: string) => Promise<{ success: boolean }>) | null
  >(null);
  const [onCancelledCallback, setOnCancelledCallback] = useState<
    (() => void) | null
  >(null);

  const openCancelModal = (
    appointment: AppointmentData,
    onCancel: (id: string, reason: string) => Promise<{ success: boolean }>,
    onCancelled?: () => void,
  ) => {
    setCancelAppointment(appointment);
    setOnCancelCallback(() => onCancel);
    setOnCancelledCallback(() => onCancelled ?? null);
  };

  const closeCancelModal = () => {
    setCancelAppointment(null);
    setOnCancelCallback(null);
    setOnCancelledCallback(null);
  };

  // Only cancel is wired up for the user side; the other five action modals
  // are doctor-only and left as noops.
  const modalsApi: AppointmentModalsApi = {
    openApproveModal: () => {},
    openDeclineModal: () => {},
    openCancelModal: openCancelModal,
    openRescheduleModal: () => {},
    openCompleteModal: () => {},
    openNoShowModal: () => {},
  };

  // Settings modals — simple open/close, self-contained components.
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const settingsApi: UserSettingsModalsApi = {
    openChangePasswordModal: () => setIsPasswordModalOpen(true),
    openDeleteAccountModal: () => setIsDeleteModalOpen(true),
  };

  return (
    <BookingContext.Provider value={() => setIsBookingOpen(true)}>
      <AppointmentModalsContext.Provider value={modalsApi}>
        <UserSettingsModalsContext.Provider value={settingsApi}>
          <div className="min-h-screen bg-slate-100 font-sans overflow-x-hidden">
            {/* Fixed Config-Driven Navigation Sidebar */}
            <Sidebar
              config={patientNavigationConfig}
              user={defaultPatientUser}
              isMobileOpen={isSidebarOpen}
              onClose={() => setIsSidebarOpen(false)}
            />

            {/* Main Content Area offset by sidebar width on desktop */}
            <div className="md:pl-64 flex flex-col min-h-screen pt-16 lg:pt-20">
              {/* Top Header */}
              <DashboardHeader onMenuToggle={() => setIsSidebarOpen(true)} />

              {/* Dynamic Page Routing Frame */}
              <main className="flex-1 overflow-y-auto p-4 lg:p-8 animate-page-fade">
                {children}
              </main>
            </div>
          </div>

          {/* Global Stepper Booking Modal */}
          <BookAppointmentModal
            isOpen={isBookingOpen}
            onClose={() => setIsBookingOpen(false)}
          />

          {/* Global Cancel Modal — user side, reason is optional */}
          <CancelAppointmentModal
            isOpen={cancelAppointment !== null}
            onClose={closeCancelModal}
            appointment={cancelAppointment}
            onCancel={onCancelCallback ?? (async () => ({ success: false }))}
            onAppointmentUpdated={onCancelledCallback ?? undefined}
            requireReason={false}
            entityLabel="Doctor"
            warningText="Cancelling this appointment will notify the clinic and release your booked time slot."
          />

          {/* Global Settings Modals */}
          <ChangePasswordModal
            isOpen={isPasswordModalOpen}
            onClose={() => setIsPasswordModalOpen(false)}
          />

          <DeleteAccountModal
            isOpen={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
          />
        </UserSettingsModalsContext.Provider>
      </AppointmentModalsContext.Provider>
    </BookingContext.Provider>
  );
}
