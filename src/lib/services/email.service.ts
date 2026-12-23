import { Resend } from "resend";
import { generateAppointmentIcs } from "./calendar.service";

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;
const DEFAULT_FROM =
  process.env.RESEND_FROM_EMAIL || "DTC Telemedicine <onboarding@resend.dev>";
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || "duromtouchclinic@gmail.com";
const APP_URL = (
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
).replace(/\/+$/, "");

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDateDisplay(dateStr: string | Date): string {
  const d = new Date(dateStr);
  return d.toLocaleString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

function baseEmailTemplate({
  headline,
  preheader,
  contentHtml,
  ctaText,
  ctaUrl,
}: {
  headline: string;
  preheader?: string;
  contentHtml: string;
  ctaText?: string;
  ctaUrl?: string;
}) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${headline}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
    
    <!-- Header -->
    <div style="background-color: #0f172a; padding: 24px 32px; text-align: left;">
      <h1 style="color: #ffffff; font-size: 20px; font-weight: 700; margin: 0; letter-spacing: -0.5px;">
        DTC <span style="color: #ef4444;">Telemedicine</span>
      </h1>
    </div>

    <!-- Body Content -->
    <div style="padding: 32px;">
      <h2 style="font-size: 20px; font-weight: 600; color: #0f172a; margin-top: 0; margin-bottom: 16px;">
        ${headline}
      </h2>
      
      <div style="font-size: 15px; line-height: 1.6; color: #334155;">
        ${contentHtml}
      </div>

      ${
        ctaText && ctaUrl
          ? `
      <div style="margin-top: 32px; margin-bottom: 16px; text-align: center;">
        <a href="${ctaUrl}" style="background-color: #ef4444; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 15px; display: inline-block;">
          ${ctaText}
        </a>
      </div>
      `
          : ""
      }
    </div>

    <!-- Footer -->
    <div style="background-color: #f1f5f9; padding: 20px 32px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0;">
      <p style="margin: 0 0 4px 0;">This is an automated message from DTC Telemedicine.</p>
      <p style="margin: 0;">If you have any questions, please contact our support team.</p>
    </div>

  </div>
</body>
</html>
  `.trim();
}

// ---------------------------------------------------------------------------
// 1. APPOINTMENT CONFIRMED (With .ics calendar invite)
// ---------------------------------------------------------------------------

export async function sendAppointmentConfirmedEmails(params: {
  appointmentId: string;
  scheduledAt: string;
  meetingLink?: string;
  doctorName?: string;
  doctorEmail?: string;
  patientName?: string;
  patientEmail?: string;
  serviceName?: string;
}) {
  if (!resend) {
    console.warn(
      "[EmailService] RESEND_API_KEY is not set. Skipping email dispatch.",
    );
    return;
  }

  const formattedDate = formatDateDisplay(params.scheduledAt);
  const docName = params.doctorName || "Doctor";
  const patName = params.patientName || "Patient";
  const patientAppointmentUrl = `${APP_URL}/user/appointments/${params.appointmentId}`;
  const doctorAppointmentUrl = `${APP_URL}/doctor/appointments/${params.appointmentId}`;
  const meetLink = params.meetingLink || patientAppointmentUrl;

  // Generate .ics attachment
  const icsString = generateAppointmentIcs({
    appointmentId: params.appointmentId,
    scheduledAt: params.scheduledAt,
    durationMinutes: 60,
    summary: `Consultation: ${patName} & Dr. ${docName}`,
    description: `Online consultation on DTC Telemedicine.\nMeeting Link: ${meetLink}\nPatient: ${patName}\nDoctor: Dr. ${docName}`,
    meetingLink: meetLink,
    doctorName: docName,
    doctorEmail: params.doctorEmail,
    patientName: patName,
    patientEmail: params.patientEmail,
    method: "REQUEST",
    status: "CONFIRMED",
  });

  const icsAttachment = {
    filename: "consultation.ics",
    content: Buffer.from(icsString, "utf-8"),
    contentType: "text/calendar; method=REQUEST; charset=UTF-8",
  };

  // 1. Email to Patient
  if (params.patientEmail) {
    const patientHtml = baseEmailTemplate({
      headline: "Your Appointment is Confirmed!",
      contentHtml: `
        <p>Hello <strong>${patName}</strong>,</p>
        <p>Great news! Your upcoming medical consultation has been approved by <strong>Dr. ${docName}</strong>.</p>
        
        <div style="background-color: #f8fafc; border-left: 4px solid #ef4444; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
          <p style="margin: 0 0 6px 0;"><strong>Date & Time:</strong> ${formattedDate}</p>
          <p style="margin: 0 0 6px 0;"><strong>Clinician:</strong> Dr. ${docName}</p>
          ${params.serviceName ? `<p style="margin: 0 0 6px 0;"><strong>Service:</strong> ${params.serviceName}</p>` : ""}
          <p style="margin: 0 0 6px 0;"><strong>Location:</strong> Online Video Call</p>
          <p style="margin: 0;"><strong>Meeting Link:</strong> ${
            params.meetingLink
              ? `<a href="${escapeHtml(params.meetingLink)}">${escapeHtml(params.meetingLink)}</a>`
              : `<a href="${patientAppointmentUrl}">Available in appointment details</a>`
          }</p>
        </div>

        <p>A calendar invitation file (<strong>.ics</strong>) is attached to this email. You can open it to automatically add this consultation and reminder to Google Calendar, Apple Calendar, or Outlook.</p>
      `,
      ctaText: "View Appointment Details",
      ctaUrl: patientAppointmentUrl,
    });

    const { error: patError } = await resend.emails.send(
      {
        from: DEFAULT_FROM,
        to: [params.patientEmail],
        subject: `Confirmed: Consultation with Dr. ${docName} on ${formattedDate}`,
        html: patientHtml,
        attachments: [icsAttachment],
      },
      {
        idempotencyKey: `confirmed-patient/${params.appointmentId}/${params.scheduledAt}`,
      },
    );

    if (patError) {
      console.error(
        "[EmailService] Failed to send confirmation to patient:",
        patError.message,
      );
    }
  }

  // 2. Email to Doctor
  if (params.doctorEmail) {
    const doctorHtml = baseEmailTemplate({
      headline: "Consultation Confirmed",
      contentHtml: `
        <p>Hello <strong>Dr. ${docName}</strong>,</p>
        <p>You have an upcoming consultation confirmed with <strong>${patName}</strong>.</p>
        
        <div style="background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
          <p style="margin: 0 0 6px 0;"><strong>Date & Time:</strong> ${formattedDate}</p>
          <p style="margin: 0 0 6px 0;"><strong>Patient:</strong> ${patName}</p>
          ${params.serviceName ? `<p style="margin: 0 0 6px 0;"><strong>Service:</strong> ${params.serviceName}</p>` : ""}
          <p style="margin: 0;"><strong>Meeting Link:</strong> <a href="${meetLink}">${meetLink}</a></p>
        </div>

        <p>The calendar event file (<strong>.ics</strong>) is attached so you can sync it directly with your calendar schedule.</p>
      `,
      ctaText: "View Appointment Details",
      ctaUrl: doctorAppointmentUrl,
    });

    const { error: docError } = await resend.emails.send(
      {
        from: DEFAULT_FROM,
        to: [params.doctorEmail],
        subject: `Upcoming Consultation: ${patName} on ${formattedDate}`,
        html: doctorHtml,
        attachments: [icsAttachment],
      },
      {
        idempotencyKey: `confirmed-doctor/${params.appointmentId}/${params.scheduledAt}`,
      },
    );

    if (docError) {
      console.error(
        "[EmailService] Failed to send confirmation to doctor:",
        docError.message,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 2. APPOINTMENT CANCELLED (With .ics cancellation)
// ---------------------------------------------------------------------------

export async function sendAppointmentCancelledEmails(params: {
  appointmentId: string;
  scheduledAt: string;
  reason?: string;
  cancelledBy?: string;
  doctorName?: string;
  doctorEmail?: string;
  patientName?: string;
  patientEmail?: string;
}) {
  if (!resend) return;

  const formattedDate = formatDateDisplay(params.scheduledAt);
  const docName = params.doctorName || "Doctor";
  const patName = params.patientName || "Patient";
  const reasonText = params.reason || "No reason provided.";

  // Generate cancellation .ics
  const icsCancelString = generateAppointmentIcs({
    appointmentId: params.appointmentId,
    scheduledAt: params.scheduledAt,
    summary: `CANCELLED: Consultation with Dr. ${docName}`,
    description: `This consultation has been cancelled.\nReason: ${reasonText}`,
    doctorName: docName,
    doctorEmail: params.doctorEmail,
    patientName: patName,
    patientEmail: params.patientEmail,
    method: "CANCEL",
    status: "CANCELLED",
    sequence: 1,
  });

  const icsCancelAttachment = {
    filename: "cancellation.ics",
    content: Buffer.from(icsCancelString, "utf-8"),
    contentType: "text/calendar; method=CANCEL; charset=UTF-8",
  };

  // Notify Patient
  if (params.patientEmail) {
    const patientHtml = baseEmailTemplate({
      headline: "Appointment Cancelled",
      contentHtml: `
        <p>Hello <strong>${patName}</strong>,</p>
        <p>Your consultation scheduled for <strong>${formattedDate}</strong> has been cancelled.</p>
        
        <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
          <p style="margin: 0 0 6px 0; color: #991b1b;"><strong>Reason for Cancellation:</strong></p>
          <p style="margin: 0; color: #7f1d1d;">${reasonText}</p>
        </div>

        <p>The attached calendar file will update your calendar to remove or strike off this event.</p>
      `,
      ctaText: "View Appointment Details",
      ctaUrl: `${APP_URL}/user/appointments/${params.appointmentId}`,
    });

    await resend.emails.send(
      {
        from: DEFAULT_FROM,
        to: [params.patientEmail],
        subject: `Cancelled: Consultation on ${formattedDate}`,
        html: patientHtml,
        attachments: [icsCancelAttachment],
      },
      {
        idempotencyKey: `cancelled-patient/${params.appointmentId}/${params.scheduledAt}`,
      },
    );
  }

  // Notify Doctor (especially if cancelled by patient)
  if (params.doctorEmail) {
    const doctorHtml = baseEmailTemplate({
      headline: "Consultation Cancelled",
      contentHtml: `
        <p>Hello <strong>Dr. ${docName}</strong>,</p>
        <p>The consultation with <strong>${patName}</strong> scheduled for <strong>${formattedDate}</strong> was cancelled (${params.cancelledBy === "patient" ? "by the patient" : "by clinic admin"}).</p>
        
        <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
          <p style="margin: 0; color: #7f1d1d;"><strong>Reason:</strong> ${reasonText}</p>
        </div>

        <p>Your schedule has been freed up.</p>
      `,
      ctaText: "View Appointment Details",
      ctaUrl: `${APP_URL}/doctor/appointments/${params.appointmentId}`,
    });

    await resend.emails.send(
      {
        from: DEFAULT_FROM,
        to: [params.doctorEmail],
        subject: `Cancelled: ${patName} on ${formattedDate}`,
        html: doctorHtml,
        attachments: [icsCancelAttachment],
      },
      {
        idempotencyKey: `cancelled-doctor/${params.appointmentId}/${params.scheduledAt}`,
      },
    );
  }
}

// ---------------------------------------------------------------------------
// 3. APPOINTMENT DECLINED (To Patient)
// ---------------------------------------------------------------------------

export async function sendAppointmentDeclinedEmail(params: {
  appointmentId: string;
  scheduledAt: string;
  reason?: string;
  patientName?: string;
  patientEmail?: string;
  doctorName?: string;
}) {
  if (!resend || !params.patientEmail) return;

  const formattedDate = formatDateDisplay(params.scheduledAt);
  const patName = params.patientName || "Patient";
  const docName = params.doctorName
    ? `by Dr. ${params.doctorName}`
    : "by our clinical team";
  const reasonText =
    params.reason || "The doctor was unavailable at the requested time.";

  const html = baseEmailTemplate({
    headline: "Appointment Request Declined",
    contentHtml: `
      <p>Hello <strong>${patName}</strong>,</p>
      <p>Your appointment request for <strong>${formattedDate}</strong> could not be accepted ${docName}.</p>
      
      <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
        <p style="margin: 0; color: #7f1d1d;"><strong>Reason:</strong> ${reasonText}</p>
      </div>

      <p>You can choose an alternative time or request another available clinician on the portal.</p>
    `,
    ctaText: "View Appointment Details",
    ctaUrl: `${APP_URL}/user/appointments/${params.appointmentId}`,
  });

  await resend.emails.send(
    {
      from: DEFAULT_FROM,
      to: [params.patientEmail],
      subject: `Appointment Request Declined - DTC Telemedicine`,
      html,
    },
    {
      idempotencyKey: `declined-patient/${params.appointmentId}/${params.scheduledAt}`,
    },
  );
}

// ---------------------------------------------------------------------------
// 4. APPOINTMENT COMPLETED (To Patient)
// ---------------------------------------------------------------------------

export async function sendAppointmentCompletedEmail(params: {
  appointmentId: string;
  patientName?: string;
  patientEmail?: string;
  doctorName?: string;
}) {
  if (!resend || !params.patientEmail) return;

  const patName = params.patientName || "Patient";
  const docName = params.doctorName
    ? `Dr. ${params.doctorName}`
    : "your clinician";

  const html = baseEmailTemplate({
    headline: "Consultation Complete - Summary & Notes",
    contentHtml: `
      <p>Hello <strong>${patName}</strong>,</p>
      <p>Thank you for completing your consultation with <strong>${docName}</strong>.</p>
      <p>Your clinical notes, consultation summary, and any associated medical records for this visit are now available on your appointment details page.</p>
    `,
    ctaText: "View Appointment Details",
    ctaUrl: `${APP_URL}/user/appointments/${params.appointmentId}`,
  });

  const { error } = await resend.emails.send(
    {
      from: DEFAULT_FROM,
      to: [params.patientEmail],
      subject: `Your Consultation Summary is Available - DTC Telemedicine`,
      html,
    },
    { idempotencyKey: `completed-patient/${params.appointmentId}` },
  );

  if (error) {
    console.error(
      "[EmailService] Failed to send completion email:",
      error.message,
    );
  }
}

// ---------------------------------------------------------------------------
// 5. WELCOME / ONBOARDING EMAIL (After Registration Payment)
// ---------------------------------------------------------------------------

export async function sendWelcomeEmail(params: {
  patientId: string;
  patientEmail?: string | null;
  patientName?: string | null;
  amount?: number;
  currency?: string;
}) {
  if (!resend || !params.patientEmail) return;

  const safeName = escapeHtml(params.patientName || "there");
  const curr = escapeHtml(params.currency || "NGN");
  const hasAmount = typeof params.amount === "number" && params.amount > 0;
  const formattedAmount = hasAmount
    ? Number(params.amount).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : null;

  const html = baseEmailTemplate({
    headline: `Welcome to Durom's Touch Clinic!`,
    contentHtml: `
      <p>Hello <strong>${safeName}</strong>,</p>
      <p>Your registration is complete and your patient account is now <strong>active</strong>. Welcome to Durom&apos;s Touch Clinic!</p>

      ${
        formattedAmount
          ? `
      <div style="background-color: #f0fdf4; border-left: 4px solid #22c55e; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
        <p style="margin: 0 0 4px 0; color: #166534;"><strong>Registration Payment Confirmed</strong></p>
        <p style="margin: 0; color: #15803d;">Amount Paid: <strong>${curr} ${formattedAmount}</strong></p>
      </div>
      `
          : ""
      }

      <p>From your patient dashboard, you can now:</p>
      <ul style="padding-left: 20px; margin: 12px 0; color: #334155;">
        <li style="margin-bottom: 6px;">Book virtual consultations with available clinicians</li>
        <li style="margin-bottom: 6px;">Record and track your vitals</li>
        <li style="margin-bottom: 6px;">Upload prior test results and access your clinical notes anytime</li>
      </ul>
    `,
    ctaText: "Go to Your Dashboard",
    ctaUrl: `${APP_URL}/user/overview`,
  });

  const { error } = await resend.emails.send(
    {
      from: DEFAULT_FROM,
      to: [params.patientEmail],
      subject: `Welcome to Durom's Touch Clinic — Your Account is Active!`,
      html,
    },
    { idempotencyKey: `welcome/${params.patientId}` },
  );

  if (error) {
    console.error(
      "[EmailService] Failed to send welcome email:",
      error.message,
    );
  }
}

// ---------------------------------------------------------------------------
// 6. SUPPORT CONTACT EMAIL (Help Page -> Clinic Support Inbox)
// ---------------------------------------------------------------------------

export async function sendSupportContactEmail(params: {
  topic: string;
  senderEmail: string;
  senderName?: string | null;
  userId?: string;
  subject: string;
  message: string;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  if (!resend) {
    console.warn(
      "[EmailService] RESEND_API_KEY is not set. Skipping support email.",
    );
    return { success: false, error: "Email service is not configured." };
  }

  const safeTopic = escapeHtml(params.topic);
  const safeSenderEmail = escapeHtml(params.senderEmail);
  const safeSenderName = escapeHtml(params.senderName || "Registered User");
  const safeSubject = escapeHtml(params.subject);
  const safeMessageHtml = escapeHtml(params.message).replace(/\n/g, "<br />");

  const html = baseEmailTemplate({
    headline: "New Support Request",
    contentHtml: `
      <p>A user submitted a message through the Help Center support form.</p>

      <div style="background-color: #f8fafc; border-left: 4px solid #0149ff; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
        <p style="margin: 0 0 6px 0;"><strong>From:</strong> ${safeSenderName}</p>
        <p style="margin: 0 0 6px 0;"><strong>Reply-To Email:</strong> <a href="mailto:${safeSenderEmail}">${safeSenderEmail}</a></p>
        <p style="margin: 0 0 6px 0;"><strong>Topic:</strong> ${safeTopic}</p>
        <p style="margin: 0;"><strong>Subject:</strong> ${safeSubject}</p>
        ${params.userId ? `<p style="margin: 6px 0 0 0; font-size: 12px; color: #64748b;"><strong>User ID:</strong> ${escapeHtml(params.userId)}</p>` : ""}
      </div>

      <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-top: 16px;">
        <p style="margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b;"><strong>Message</strong></p>
        <p style="margin: 0; color: #1e293b; line-height: 1.6;">${safeMessageHtml}</p>
      </div>

      <p style="margin-top: 16px; font-size: 13px; color: #64748b;">
        Click <strong>Reply</strong> in your email client to respond directly to <strong>${safeSenderEmail}</strong>.
      </p>
    `,
  });

  const { data, error } = await resend.emails.send({
    from: DEFAULT_FROM,
    to: [SUPPORT_EMAIL],
    replyTo: params.senderEmail,
    subject: `[Support - ${params.topic}] ${params.subject}`,
    html,
  });

  if (error) {
    console.error(
      "[EmailService] Failed to send support email:",
      error.message,
    );
    return { success: false, error: error.message };
  }

  return { success: true, id: data?.id };
}
