/**
 * Pure RFC 5545 iCalendar (.ics) generator for DTC Telemedicine consultations.
 * Compatible with Google Calendar, Apple Calendar, and Microsoft Outlook.
 */

export interface CalendarEventOptions {
  appointmentId: string;
  scheduledAt: string | Date;
  durationMinutes?: number;
  summary: string;
  description: string;
  meetingLink?: string;
  doctorName?: string;
  doctorEmail?: string;
  patientName?: string;
  patientEmail?: string;
  method?: "REQUEST" | "CANCEL";
  status?: "CONFIRMED" | "CANCELLED";
  sequence?: number;
}

/**
 * Format a Date object into UTC string for iCalendar: YYYYMMDDTHHMMSSZ
 */
function formatUtcIcs(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

/**
 * Escape special characters in text according to RFC 5545:
 * Commas, semicolons, and newlines must be escaped with a backslash.
 */
function escapeIcsText(str: string): string {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export function generateAppointmentIcs(options: CalendarEventOptions): string {
  const startDate = new Date(options.scheduledAt);
  const duration = options.durationMinutes || 60;
  const endDate = new Date(startDate.getTime() + duration * 60 * 1000);
  const nowDate = new Date();

  const uid = `appointment-${options.appointmentId}@dtctelemedicine.com`;
  const sequence = options.sequence ?? 0;
  const method = options.method || "REQUEST";
  const status =
    options.status || (method === "CANCEL" ? "CANCELLED" : "CONFIRMED");

  const startUtc = formatUtcIcs(startDate);
  const endUtc = formatUtcIcs(endDate);
  const stampUtc = formatUtcIcs(nowDate);

  const summary = escapeIcsText(options.summary);
  const description = escapeIcsText(options.description);
  const location = options.meetingLink
    ? escapeIcsText(options.meetingLink)
    : "Online Video Consultation";

  // Build attendees
  const attendeeLines: string[] = [];
  if (options.doctorEmail) {
    const docName = options.doctorName
      ? escapeIcsText(options.doctorName)
      : "Doctor";
    attendeeLines.push(
      `ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;CN=${docName}:mailto:${options.doctorEmail}`,
    );
  }
  if (options.patientEmail) {
    const patName = options.patientName
      ? escapeIcsText(options.patientName)
      : "Patient";
    attendeeLines.push(
      `ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;CN=${patName}:mailto:${options.patientEmail}`,
    );
  }

  const icsLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DTC Telemedicine//Consultations//EN",
    "CALSCALE:GREGORIAN",
    `METHOD:${method}`,
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `SEQUENCE:${sequence}`,
    `DTSTAMP:${stampUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    `STATUS:${status}`,
    "ORGANIZER;CN=DTC Clinic:mailto:no-reply@dtctelemed.com",
    ...attendeeLines,
  ];

  // Include 30-minute reminder alarm for active/confirmed meetings
  if (method !== "CANCEL") {
    icsLines.push(
      "BEGIN:VALARM",
      "TRIGGER:-PT30M",
      "ACTION:DISPLAY",
      "DESCRIPTION:Reminder: Your consultation starts in 30 minutes",
      "END:VALARM",
    );
  }

  icsLines.push("END:VEVENT", "END:VCALENDAR");

  // RFC 5545 specifies CRLF line endings
  return icsLines.join("\r\n");
}
