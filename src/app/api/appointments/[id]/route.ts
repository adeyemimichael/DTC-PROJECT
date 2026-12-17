import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  notifyAppointmentConfirmed,
  notifyAppointmentDeclined,
  notifyAppointmentCancelled,
  notifyAppointmentCompleted,
} from "@/lib/services/notification.service";
import {
  sendAppointmentConfirmedEmails,
  sendAppointmentCancelledEmails,
  sendAppointmentDeclinedEmail,
  sendAppointmentCompletedEmail,
} from "@/lib/services/email.service";

// GET /api/appointments/[id]
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const { id } = await params;

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: appointment, error: aptError } = await supabase
      .from("appointments")
      .select(
        "*, services(*), clinician:clinicians!clinician_id(id, full_name, email, phone, passport_url, specialty, default_meeting_link), patient:patients!patient_id(id, full_name, email, phone, date_of_birth, gender, blood_group, address, next_of_kin_name, next_of_kin_phone, next_of_kin_relationship, status, passport_url), payments(id, paystack_reference, paystack_access_code, status, amount, created_at)",
      )
      .eq("id", id)
      .single();

    if (aptError || !appointment) {
      return NextResponse.json(
        { error: "Appointment not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: appointment }, { status: 200 });
  } catch (err: any) {
    console.error("GET appointment by id error:", err);
    return NextResponse.json(
      { error: err.message || "Invalid request" },
      { status: 400 },
    );
  }
}

// PUT or PATCH /api/appointments/[id]
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const { id } = await params;

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const isAdmin = profile?.role === "admin";
    const body = await request.json();
    const {
      status,
      completion_note,
      completion_note_id,
      meeting_link,
      cancellation_reason,
      scheduled_at,
    } = body;

    const adminClient = createAdminClient();

    // 1. If user is patient, verify ownership & only allow cancellation
    if (!isAdmin) {
      const { data: existingApt } = await adminClient
        .from("appointments")
        .select(
          `
          id,
          patient_id,
          status,
          scheduled_at,
          clinician_id,
          patient:patients!patient_id(full_name, email),
          clinician:clinicians!clinician_id(full_name, email)
        `,
        )
        .eq("id", id)
        .single();

      if (!existingApt || existingApt.patient_id !== user.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
      }

      if (status !== "cancelled") {
        return NextResponse.json(
          {
            error: "Patients are only permitted to cancel their appointments.",
          },
          { status: 403 },
        );
      }

      // Update via admin client to satisfy RLS
      const { data: updatedApt, error: cancelError } = await adminClient
        .from("appointments")
        .update({
          status: "cancelled",
          cancelled_by: "patient",
          cancellation_reason: cancellation_reason || "Cancelled by patient",
        })
        .eq("id", id)
        .select("*, services(*)")
        .single();

      if (cancelError) {
        return NextResponse.json(
          { error: cancelError.message },
          { status: 500 },
        );
      }

      const docName = (existingApt.clinician as any)?.full_name;
      const docEmail = (existingApt.clinician as any)?.email;
      const patName = (existingApt.patient as any)?.full_name;
      const patEmail = (existingApt.patient as any)?.email;

      // 1. In-app notification to clinician
      if (existingApt.clinician_id) {
        await notifyAppointmentCancelled({
          userId: existingApt.clinician_id,
          appointmentId: id,
          scheduledAt: existingApt.scheduled_at,
          reason: cancellation_reason || "Cancelled by patient",
          cancelledBy: "patient",
        });
      }

      // 2. Email notification + cancellation .ics to doctor and patient
      await sendAppointmentCancelledEmails({
        appointmentId: id,
        scheduledAt: existingApt.scheduled_at,
        reason: cancellation_reason || "Cancelled by patient",
        cancelledBy: "patient",
        doctorName: docName,
        doctorEmail: docEmail,
        patientName: patName,
        patientEmail: patEmail,
      });

      return NextResponse.json({ data: updatedApt }, { status: 200 });
    }

    // 2. Admin update (can change status, meeting link, notes, etc.)
    const updatePayload: Record<string, any> = {};

    if (status) updatePayload.status = status;
    if (meeting_link !== undefined) updatePayload.meeting_link = meeting_link;
    if (completion_note !== undefined)
      updatePayload.completion_note = completion_note;
    if (completion_note_id !== undefined)
      updatePayload.completion_note_id = completion_note_id;
    if (scheduled_at) updatePayload.scheduled_at = scheduled_at;

    if (status === "declined") {
      updatePayload.cancelled_by = "admin";
      updatePayload.cancellation_reason =
        cancellation_reason || "Declined by doctor";
    } else if (status === "cancelled") {
      updatePayload.cancelled_by = "admin";
      updatePayload.cancellation_reason =
        cancellation_reason || "Cancelled by clinic";
    } else if (status) {
      // Moving back into a live/active state clears any stale cancellation metadata
      updatePayload.cancellation_reason = null;
      updatePayload.cancelled_by = null;
    } else if (cancellation_reason !== undefined) {
      updatePayload.cancellation_reason = cancellation_reason;
    }

    // Ensure rescheduled appointments moved directly to `confirmed` get the clinician's
    // default meeting link if no link was already saved on the appointment.
    if (status === "confirmed" && meeting_link === undefined) {
      const { data: existing } = await adminClient
        .from("appointments")
        .select(
          "meeting_link, clinician:clinicians!clinician_id(default_meeting_link)",
        )
        .eq("id", id)
        .single();

      const defaultLink = (existing?.clinician as any)?.default_meeting_link;
      if (!existing?.meeting_link && defaultLink) {
        updatePayload.meeting_link = defaultLink;
      }
    }

    const { data: updatedAppointment, error: updateError } = await adminClient
      .from("appointments")
      .update(updatePayload)
      .eq("id", id)
      .select(
        `
        *,
        services(*),
        clinician:clinicians!clinician_id(id, full_name, email, default_meeting_link),
        patient:patients!patient_id(id, full_name, email)
      `,
      )
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    const docName = (updatedAppointment.clinician as any)?.full_name;
    const docEmail = (updatedAppointment.clinician as any)?.email;
    const patName = (updatedAppointment.patient as any)?.full_name;
    const patEmail = (updatedAppointment.patient as any)?.email;

    // 3. Trigger contextual in-app notifications & email dispatches
    if (status === "confirmed") {
      await notifyAppointmentConfirmed({
        patientId: updatedAppointment.patient_id,
        appointmentId: id,
        scheduledAt: updatedAppointment.scheduled_at,
        meetingLink: updatedAppointment.meeting_link,
        doctorName: docName,
      });

      await sendAppointmentConfirmedEmails({
        appointmentId: id,
        scheduledAt: updatedAppointment.scheduled_at,
        meetingLink: updatedAppointment.meeting_link,
        doctorName: docName,
        doctorEmail: docEmail,
        patientName: patName,
        patientEmail: patEmail,
        serviceName: (updatedAppointment.services as any)?.name,
      });
    } else if (status === "declined") {
      await notifyAppointmentDeclined({
        patientId: updatedAppointment.patient_id,
        appointmentId: id,
        scheduledAt: updatedAppointment.scheduled_at,
        reason: updatedAppointment.cancellation_reason,
      });

      await sendAppointmentDeclinedEmail({
        appointmentId: id,
        scheduledAt: updatedAppointment.scheduled_at,
        reason: updatedAppointment.cancellation_reason,
        patientName: patName,
        patientEmail: patEmail,
        doctorName: docName,
      });
    } else if (status === "cancelled") {
      await notifyAppointmentCancelled({
        userId: updatedAppointment.patient_id,
        appointmentId: id,
        scheduledAt: updatedAppointment.scheduled_at,
        reason: updatedAppointment.cancellation_reason,
        cancelledBy: "admin",
      });

      await sendAppointmentCancelledEmails({
        appointmentId: id,
        scheduledAt: updatedAppointment.scheduled_at,
        reason: updatedAppointment.cancellation_reason,
        cancelledBy: "admin",
        doctorName: docName,
        doctorEmail: docEmail,
        patientName: patName,
        patientEmail: patEmail,
      });
    } else if (status === "completed") {
      await notifyAppointmentCompleted({
        patientId: updatedAppointment.patient_id,
        appointmentId: id,
        doctorName: docName,
      });

      await sendAppointmentCompletedEmail({
        appointmentId: id,
        patientName: patName,
        patientEmail: patEmail,
        doctorName: docName,
      });
    }

    return NextResponse.json({ data: updatedAppointment }, { status: 200 });
  } catch (err: any) {
    console.error("PUT appointment error:", err);
    return NextResponse.json(
      { error: err.message || "Invalid request" },
      { status: 400 },
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return PUT(request, context);
}
