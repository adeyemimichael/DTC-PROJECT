'use client';

import { createContext, useContext } from 'react';
import type { AppointmentData } from '@/components/common/AppointmentDetailsModal';

/**
 * Action callback signatures — one per modal, matching the
 * underlying `useAppointments` hook operations.
 */
type ApproveFn = (id: string, meetingLink: string) => Promise<{ success: boolean }>;
type DeclineFn = (id: string, reason: string) => Promise<{ success: boolean }>;
type CancelFn = (id: string, reason: string) => Promise<{ success: boolean }>;
type RescheduleFn = (id: string, scheduledAt: string) => Promise<{ success: boolean }>;
type CompleteFn = (id: string, note: string, noteId?: string) => Promise<{ success: boolean }>;
type MarkMissedFn = (id: string) => Promise<{ success: boolean }>;

/**
 * Every function follows the same shape as the original
 * `openApproveModal`: pass the appointment, the action callback that
 * performs the API call, and an optional refresh callback fired on
 * success.
 */
export interface AppointmentModalsApi {
  openApproveModal: (
    appointment: AppointmentData,
    onApprove: ApproveFn,
    onApproved?: () => void,
  ) => void;
  openDeclineModal: (
    appointment: AppointmentData,
    onDecline: DeclineFn,
    onDeclined?: () => void,
  ) => void;
  openCancelModal: (
    appointment: AppointmentData,
    onCancel: CancelFn,
    onCancelled?: () => void,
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
  openNoShowModal: (
    appointment: AppointmentData,
    onMarkMissed: MarkMissedFn,
    onMarkedMissed?: () => void,
  ) => void;
}

const noopApi: AppointmentModalsApi = {
  openApproveModal: () => {},
  openDeclineModal: () => {},
  openCancelModal: () => {},
  openRescheduleModal: () => {},
  openCompleteModal: () => {},
  openNoShowModal: () => {},
};

export const AppointmentModalsContext =
  createContext<AppointmentModalsApi>(noopApi);

export function useAppointmentModals(): AppointmentModalsApi {
  return useContext(AppointmentModalsContext);
}
