'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  AlertTriangle,
  ThumbsDown,
  XCircle,
  UserX,
  Loader2,
} from 'lucide-react';
import type { AppointmentData } from './AppointmentDetailsModal';

export type AppointmentReasonMode = 'decline' | 'cancel' | 'noshow';

interface AppointmentReasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: AppointmentReasonMode;
  appointment: AppointmentData | null;
  /**
   * decline/cancel: (id, reason) => Promise<{ success }>
   * noshow:         (id, '')     => Promise<{ success }>
   * The empty string for noshow is ignored server-side.
   */
  onConfirm: (id: string, reason: string) => Promise<{ success: boolean }>;
  onAppointmentUpdated?: () => void;
  /** User-side cancel: reason is optional. Defaults to true (required). */
  requireReason?: boolean;
  /** Label for the entity row in the summary card. Defaults to 'Patient'. */
  entityLabel?: string;
  /** Override the warning banner body text. */
  warningText?: string;
}

const CONFIG: Record<
  AppointmentReasonMode,
  {
    title: string;
    bannerBg: string;
    bannerBorder: string;
    bannerIcon: React.ReactNode;
    bannerText: string;
    confirmBg: string;
    confirmHover: string;
    confirmIcon: React.ReactNode;
    confirmLabel: string;
    confirmingLabel: string;
    hasReason: boolean;
  }
> = {
  decline: {
    title: 'Decline Appointment',
    bannerBg: 'bg-[#ffdfdf]',
    bannerBorder: 'border-[#f80400]/20',
    bannerIcon: <AlertTriangle className="h-5 w-5 text-[#f80400] shrink-0 mt-0.5" />,
    bannerText:
      'Declining will notify the patient and release the time slot. Please provide a clear reason.',
    confirmBg: 'bg-[#f80400]',
    confirmHover: 'hover:opacity-90',
    confirmIcon: <ThumbsDown className="h-4 w-4" />,
    confirmLabel: 'Decline Appointment',
    confirmingLabel: 'Declining…',
    hasReason: true,
  },
  cancel: {
    title: 'Cancel Appointment',
    bannerBg: 'bg-rose-50',
    bannerBorder: 'border-rose-200',
    bannerIcon: <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />,
    bannerText:
      'Cancelling this confirmed appointment will notify the patient and cancel the consultation.',
    confirmBg: 'bg-rose-600',
    confirmHover: 'hover:bg-rose-700',
    confirmIcon: <XCircle className="h-4 w-4" />,
    confirmLabel: 'Cancel Appointment',
    confirmingLabel: 'Cancelling…',
    hasReason: true,
  },
  noshow: {
    title: 'Mark as No-Show',
    bannerBg: 'bg-[#e7eeff]',
    bannerBorder: 'border-[#0149ff]/20',
    bannerIcon: <UserX className="h-5 w-5 text-[#0149ff] shrink-0 mt-0.5" />,
    bannerText:
      'This will mark the appointment as missed. The time slot will be released and the patient will be notified.',
    confirmBg: 'bg-[#f80400]',
    confirmHover: 'hover:opacity-90',
    confirmIcon: <UserX className="h-4 w-4" />,
    confirmLabel: 'Mark as Missed',
    confirmingLabel: 'Marking…',
    hasReason: false,
  },
};

export function AppointmentReasonModal({
  isOpen,
  onClose,
  mode,
  appointment,
  onConfirm,
  onAppointmentUpdated,
  requireReason,
  entityLabel = 'Patient',
  warningText,
}: AppointmentReasonModalProps) {
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cfg = CONFIG[mode];

  // requireReason defaults: decline=true, cancel=true, noshow=false (no field)
  const isReasonRequired =
    requireReason !== undefined ? requireReason : cfg.hasReason;

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setIsSubmitting(false);
    }
  }, [isOpen, mode]);

  if (!isOpen || !appointment) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isReasonRequired && !reason.trim()) return;
    setIsSubmitting(true);
    const result = await onConfirm(appointment!.id, reason.trim());
    setIsSubmitting(false);
    if (result.success) {
      onAppointmentUpdated?.();
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-gray-100 overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{cfg.title}</h2>
            <p className="text-sm font-medium text-gray-500 mt-0.5">
              {appointment.patientName} · {appointment.date}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">

          {/* Warning banner */}
          <div
            className={`${cfg.bannerBg} border ${cfg.bannerBorder} rounded-2xl p-4 flex items-start gap-3`}
          >
            {cfg.bannerIcon}
            <p className="text-sm text-[#041544] font-medium leading-relaxed">
              {warningText ?? cfg.bannerText}
            </p>
          </div>

          {/* Appointment summary */}
          <div className="bg-[#f4f4f5] rounded-2xl p-4 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">{entityLabel}</span>
              <span className="font-semibold text-gray-900">{appointment.patientName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Service</span>
              <span className="font-semibold text-gray-900">{appointment.type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Scheduled</span>
              <span className="font-semibold text-gray-900">
                {appointment.date} · {appointment.time}
              </span>
            </div>
          </div>

          {/* Reason textarea — only for decline/cancel modes */}
          {cfg.hasReason && (
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-900">
                {mode === 'decline' ? 'Reason for Declining' : 'Reason for Cancellation'}{' '}
                {isReasonRequired ? (
                  <span className="text-[#f80400]">*</span>
                ) : (
                  <span className="text-gray-400 font-normal">(optional)</span>
                )}
              </label>
              <textarea
                required={isReasonRequired}
                rows={4}
                maxLength={400}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  mode === 'decline'
                    ? 'e.g. Requested specialist care requires a cardiologist. Recommending specialist referral.'
                    : 'e.g. Clinician unavailable due to an emergency. Patient may reschedule.'
                }
                className="w-full p-4 rounded-2xl border border-gray-200 text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#f80400]/20 focus:border-[#f80400] transition-all resize-none"
              />
              <div className="text-right text-xs font-medium text-gray-400">
                {reason.length}/400
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-3.5 rounded-2xl bg-[#f3f4f6] text-gray-700 font-bold text-sm hover:bg-gray-200 transition-colors cursor-pointer text-center disabled:opacity-60"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (isReasonRequired && !reason.trim())}
              className={`flex-1 py-3.5 rounded-2xl ${cfg.confirmBg} ${cfg.confirmHover} text-white font-bold text-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 shadow-md`}
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                cfg.confirmIcon
              )}
              {isSubmitting ? cfg.confirmingLabel : cfg.confirmLabel}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
