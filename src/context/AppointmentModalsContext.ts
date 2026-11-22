'use client';

import { createContext, useContext } from 'react';
import type { AppointmentData } from '@/components/common/AppointmentDetailsModal';
import type { AppointmentReasonMode } from '@/components/common/AppointmentReasonModal';

// ── Callback signatures ───────────────────────────────────────────────────────
type ApproveFn         = (id: string, meetingLink: string) => Promise<{ success: boolean }>;
type ReasonFn          = (id: string, reason: string)      => Promise<{ success: boolean }>;
type RescheduleFn      = (id: string, scheduledAt: string) => Promise<{ success: boolean }>;
type CompleteFn        = (id: string, note: string, noteId?: string) => Promise<{ success: boolean }>;
type UpdateMeetingLinkFn = (id: string, link: string)      => Promise<{ success: boolean }>;

// ── Details modal callback bundle ─────────────────────────────────────────────
export interface DetailsModalCallbacks {
  onUpdateAppointment:  (updated: AppointmentData) => void;
  onOpenApprove:        () => void;
  onOpenDecline:        () => void;
  onOpenCancel:         () => void;
  onOpenReschedule:     () => void;
  onOpenComplete:       () => void;
  onOpenNoShow:         () => void;
  /** Optional — the layout provides a default via openDocumentViewer if not supplied. */
  onViewDocument?:      (storagePath: string, title: string, category?: string) => void;
  onUpdateMeetingLink:  UpdateMeetingLinkFn;
  onAppointmentUpdated: () => void;
}

// ── Reason modal opener config ─────────────────────────────────────────────────
export interface ReasonModalConfig {
  /** Which visual/text variant to use. */
  mode: AppointmentReasonMode;
  /** User-side cancel: pass false to make reason optional. Default true. */
  requireReason?: boolean;
  /** Entity label in the summary row. Default 'Patient'. */
  entityLabel?: string;
  /** Override the warning banner text. */
  warningText?: string;
}

// ── Context API ───────────────────────────────────────────────────────────────
export interface AppointmentModalsApi {
  /** Opens the BookAppointmentModal (replaces BookingContext). */
  openBookingModal: () => void;

  openDetailsModal: (
    appointment: AppointmentData,
    callbacks: DetailsModalCallbacks,
  ) => void;

  openApproveModal: (
    appointment: AppointmentData,
    onApprove: ApproveFn,
    onApproved?: () => void,
  ) => void;

  /**
   * Single opener for decline / cancel / noshow.
   * Pass the ReasonFn for decline & cancel, or a wrapper (id, _) => … for noshow.
   */
  openReasonModal: (
    appointment: AppointmentData,
    onConfirm: ReasonFn,
    config: ReasonModalConfig,
    onDone?: () => void,
  ) => void;

  openRescheduleModal: (
    appointment: AppointmentData,
    onReschedule: RescheduleFn,
    onRescheduled?: () => void,
  ) => void;

  openCompleteModal: (
    appointment: AppointmentData,
    onComplete: CompleteFn,
    onCompleted?: () => void,
  ) => void;
}

const noopApi: AppointmentModalsApi = {
  openBookingModal:   () => {},
  openDetailsModal:   () => {},
  openApproveModal:   () => {},
  openReasonModal:    () => {},
  openRescheduleModal: () => {},
  openCompleteModal:  () => {},
};

export const AppointmentModalsContext =
  createContext<AppointmentModalsApi>(noopApi);

export function useAppointmentModals(): AppointmentModalsApi {
  return useContext(AppointmentModalsContext);
}
