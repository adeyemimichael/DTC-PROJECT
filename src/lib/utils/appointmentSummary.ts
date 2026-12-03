export interface AppointmentSummaryInput {
  scheduled_at: string;
  status: string;
}

export interface AppointmentSummary {
  total_visits: number;
  last_visit: string | null;
  next_appointment: string | null;
}

/**
 * Computes total completed visits, most recent completed visit date,
 * and earliest upcoming confirmed/pending_approval appointment date.
 */
export function computeAppointmentSummary(
  appointments: AppointmentSummaryInput[] = [],
): AppointmentSummary {
  const nowMs = Date.now();

  const completed = appointments
    .filter((apt) => apt.status === "completed" && apt.scheduled_at)
    .sort(
      (a, b) =>
        new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime(),
    );

  const upcoming = appointments
    .filter(
      (apt) =>
        (apt.status === "confirmed" || apt.status === "pending_approval") &&
        apt.scheduled_at &&
        new Date(apt.scheduled_at).getTime() >= nowMs,
    )
    .sort(
      (a, b) =>
        new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime(),
    );

  return {
    total_visits: completed.length,
    last_visit: completed[0]?.scheduled_at ?? null,
    next_appointment: upcoming[0]?.scheduled_at ?? null,
  };
}

/**
 * Formats an appointment ISO timestamp into a concise display date (e.g. "Dec 3, 2026").
 */
export function formatAppointmentShortDate(
  isoDate?: string | null,
  fallback = "—",
): string {
  if (!isoDate) return fallback;

  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return fallback;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
