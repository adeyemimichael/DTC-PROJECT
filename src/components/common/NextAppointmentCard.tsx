'use client';

import Link from 'next/link';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import {
  Calendar,
  Clock,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { useAppointments } from '@/hooks';
import { useAppointmentModals } from '@/context/AppointmentModalsContext';
import type { AppointmentData } from '@/components/common/AppointmentDetailsModal';
import type { Appointment } from '@/lib/types/appointment';

/** Format a price number with the service's real currency */
function formatPrice(price: number, currency = 'NGN'): string {
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${currency} ${Number(price).toLocaleString()}`;
  }
}

/** Format an ISO date to "June 03, 2026 at 10:30 AM" */
function formatAppointmentDate(iso: string): string {
  const date = new Date(iso);
  const dateStr = date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: '2-digit',
  });
  const timeStr = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${dateStr} at ${timeStr}`;
}

/** Friendly status label */
function statusLabel(status: string): string {
  switch (status) {
    case 'pending_payment':   return 'Pending Payment';
    case 'pending_approval':  return 'Awaiting Approval';
    case 'confirmed':         return 'Confirmed';
    default:
      return status.charAt(0).toUpperCase() + status.slice(1);
  }
}

/** Badge variant per status */
function badgeVariant(status: string): 'success' | 'warning' | 'subtle' {
  if (status === 'confirmed')                           return 'success';
  if (['pending', 'pending_approval', 'pending_payment'].includes(status)) return 'warning';
  return 'subtle';
}

export function NextAppointmentCard() {
  // Use the same hook as the full appointments page — upcoming: true scopes
  // the query to only future non-cancelled/declined appointments.
  const { appointments, isLoading, error, cancelAppointment } = useAppointments({
    upcoming: true,
    autoFetch: true,
  });

  const { openReasonModal } = useAppointmentModals();

  // Pick the soonest confirmed / pending_approval / pending appointment
  const ACTIVE_STATUSES = ['confirmed', 'pending_approval', 'pending'];
  const next: Appointment | null =
    appointments
      .filter((a) => ACTIVE_STATUSES.includes(a.status))
      .sort(
        (a, b) =>
          new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime(),
      )[0] ?? null;

  // ── Loading / error / empty states ───────────────────────────────────────
  if (isLoading) {
    return (
      <Card className="p-10 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary-blue" />
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-10 text-center text-sm text-rose-500 font-normal">
        {error}
      </Card>
    );
  }

  if (!next) {
    return (
      <Card className="p-10 flex flex-col items-center justify-center text-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
          <Calendar className="h-6 w-6 text-slate-400" />
        </div>
        <p className="text-sm text-primary-gray font-medium">
          No upcoming appointments
        </p>
        <p className="text-xs text-slate-400 font-normal max-w-xs">
          Book a consultation to get started.
        </p>
      </Card>
    );
  }

  const serviceName  = next.services?.name || 'Consultation';
  const doctorName   = next.clinician?.full_name || 'Assigned Clinician';
  const price        = Number(next.services?.price ?? 0);
  const currency     = next.services?.currency || 'NGN';
  const durationMins = next.services?.duration_minutes ?? next.services?.duration ?? 30;

  // Maps the raw API Appointment to the display shape consumed by the
  // shared CancelAppointmentModal (rendered once at the layout level).
  function toCancelData(app: Appointment): AppointmentData {
    return {
      id: app.id,
      patientName: app.clinician?.full_name ?? 'Assigned Clinician',
      age: '—',
      gender: '—',
      bloodType: '—',
      avatar: '',
      date: new Date(app.scheduled_at).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
      time: new Date(app.scheduled_at).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      duration: app.services?.duration_minutes
        ? `${app.services.duration_minutes} min`
        : '30 min',
      room: 'Virtual',
      isVirtual: Boolean(app.meeting_link),
      meetLink: app.meeting_link ?? undefined,
      type: app.services?.name ?? 'Consultation',
      patientId: app.patient_id
        ? app.patient_id.slice(0, 8).toUpperCase()
        : 'PATIENT',
      rawPatientId: app.patient_id,
      reason: app.reason ?? '—',
      phone: '—',
      email: '—',
      status: 'upcoming',
      rawStatus: app.status,
    };
  }

  async function handleCancel(id: string, reason: string) {
    return await cancelAppointment(id, reason.trim() || undefined);
  }

  return (
    <Card>
      {/* Card Header */}
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-base font-semibold text-black flex items-center gap-2">
          <Calendar className="h-5 w-5 text-black" />
          Next Appointment
        </h3>
        <Badge variant={badgeVariant(next.status)}>
          {statusLabel(next.status)}
        </Badge>
      </div>

      {/* Service + Doctor + Price */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-6 mb-6 gap-3">
        <div>
          <h4 className="text-xl font-semibold text-black">{serviceName}</h4>
          <p className="text-sm text-primary-gray mt-1 font-normal">
            {doctorName}
          </p>
        </div>
        <div className="text-xl font-semibold text-black shrink-0">
          {formatPrice(price, currency)}
        </div>
      </div>

      {/* Date / Time row + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-sm font-normal text-primary-gray">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            {formatAppointmentDate(next.scheduled_at)}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            {durationMins} min
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/user/appointments">
            <Button
              variant="secondary"
              size="sm"
              className="inline-flex items-center gap-1.5 w-full sm:w-auto"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View details
            </Button>
          </Link>
          <Button
            variant="danger"
            size="sm"
            onClick={() =>
              openReasonModal(
                toCancelData(next),
                handleCancel,
                {
                  mode: 'cancel',
                  requireReason: false,
                  entityLabel: 'Doctor',
                  warningText:
                    'Cancelling this appointment will notify the clinic and release your booked time slot.',
                },
              )
            }
            className="bg-secondary-lightred text-primary-red border-0 hover:bg-red-100 w-full sm:w-auto"
          >
            Cancel
          </Button>
        </div>
      </div>
    </Card>
  );
}
