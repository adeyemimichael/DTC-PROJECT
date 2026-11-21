"use client";

import { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { BookAppointmentModal } from "@/components/common/BookAppointmentModal";
import { ApproveAppointmentModal } from "@/components/common/ApproveAppointmentModal";
import { DeclineAppointmentModal } from "@/components/common/DeclineAppointmentModal";
import { CancelAppointmentModal } from "@/components/common/CancelAppointmentModal";
import { RescheduleAppointmentModal } from "@/components/common/RescheduleAppointmentModal";
import { CompleteAppointmentModal } from "@/components/common/CompleteAppointmentModal";
import { NoShowModal } from "@/components/common/NoShowModal";
import { BookingContext } from "@/context/BookingContext";
import { AppointmentModalsContext } from "@/context/AppointmentModalsContext";
import type { AppointmentModalsApi } from "@/context/AppointmentModalsContext";
import {
  doctorNavigationConfig,
  defaultDoctorUser,
} from "@/config/navigationConfig";
import type { AppointmentData } from "@/components/common/AppointmentDetailsModal";

/**
 * Reusable state holder for a single action modal.
 * Each modal needs: the appointment being acted on, the action callback
 * that performs the API call, and an optional refresh callback fired on
 * success.  `isOpen` is derived from the appointment being non-null so the
 * modal controls its own visibility via the same prop it already expects.
 */
function useActionModal<TAction extends (...args: any[]) => any>() {
  const [appointment, setAppointment] = useState<AppointmentData | null>(null);
  const [action, setAction] = useState<TAction | null>(null);
  const [onUpdated, setOnUpdated] = useState<(() => void) | null>(null);

  const open = (
    apt: AppointmentData,
    actionCb: TAction,
    updatedCb?: () => void,
  ) => {
    setAppointment(apt);
    setAction(() => actionCb);
    setOnUpdated(() => updatedCb ?? null);
  };

  const close = () => {
    setAppointment(null);
    setAction(null);
    setOnUpdated(null);
  };

  return {
    appointment,
    action,
    onUpdated: onUpdated ?? undefined,
    isOpen: appointment !== null,
    open,
    close,
  };
}

export default function DoctorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  // One state holder per action modal — all rendered once at layout level
  // so pages just call the context openers and never manage modal state.
  const approve = useActionModal<
    (id: string, link: string) => Promise<{ success: boolean }>
  >();
  const decline = useActionModal<
    (id: string, reason: string) => Promise<{ success: boolean }>
  >();
  const cancel = useActionModal<
    (id: string, reason: string) => Promise<{ success: boolean }>
  >();
  const reschedule = useActionModal<
    (id: string, scheduledAt: string) => Promise<{ success: boolean }>
  >();
  const complete = useActionModal<
    (id: string, note: string, noteId?: string) => Promise<{ success: boolean }>
  >();
  const noShow = useActionModal<(id: string) => Promise<{ success: boolean }>>();

  const modalsApi: AppointmentModalsApi = {
    openApproveModal: approve.open,
    openDeclineModal: decline.open,
    openCancelModal: cancel.open,
    openRescheduleModal: reschedule.open,
    openCompleteModal: complete.open,
    openNoShowModal: noShow.open,
  };

  return (
    <BookingContext.Provider value={() => setIsBookingOpen(true)}>
      <AppointmentModalsContext.Provider value={modalsApi}>
        <div className="min-h-screen bg-slate-100 font-sans overflow-x-hidden">
          {/* Fixed Config-Driven Navigation Sidebar */}
          <Sidebar
            config={doctorNavigationConfig}
            user={defaultDoctorUser}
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

        {/* Global Booking Modal — outside overflow wrapper */}
        <BookAppointmentModal
          isOpen={isBookingOpen}
          onClose={() => setIsBookingOpen(false)}
        />

        {/* Global Appointment Action Modals — outside overflow wrapper,
            same level as BookAppointmentModal.  All six are rendered once
            here; pages open them via the context openers. */}
        <ApproveAppointmentModal
          isOpen={approve.isOpen}
          onClose={approve.close}
          appointment={approve.appointment}
          onApprove={approve.action ?? (async () => ({ success: false }))}
          onAppointmentUpdated={approve.onUpdated}
        />

        <DeclineAppointmentModal
          isOpen={decline.isOpen}
          onClose={decline.close}
          appointment={decline.appointment}
          onDecline={decline.action ?? (async () => ({ success: false }))}
          onAppointmentUpdated={decline.onUpdated}
        />

        <CancelAppointmentModal
          isOpen={cancel.isOpen}
          onClose={cancel.close}
          appointment={cancel.appointment}
          onCancel={cancel.action ?? (async () => ({ success: false }))}
          onAppointmentUpdated={cancel.onUpdated}
        />

        <RescheduleAppointmentModal
          isOpen={reschedule.isOpen}
          onClose={reschedule.close}
          appointment={reschedule.appointment}
          onReschedule={
            reschedule.action ?? (async () => ({ success: false }))
          }
          onAppointmentUpdated={reschedule.onUpdated}
        />

        <CompleteAppointmentModal
          isOpen={complete.isOpen}
          onClose={complete.close}
          appointment={complete.appointment}
          onComplete={complete.action ?? (async () => ({ success: false }))}
          onAppointmentUpdated={complete.onUpdated}
        />

        <NoShowModal
          isOpen={noShow.isOpen}
          onClose={noShow.close}
          appointment={noShow.appointment}
          onMarkMissed={noShow.action ?? (async () => ({ success: false }))}
          onAppointmentUpdated={noShow.onUpdated}
        />
      </AppointmentModalsContext.Provider>
    </BookingContext.Provider>
  );
}
