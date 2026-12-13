import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendSupportContactEmail } from "@/lib/services/email.service";

const ALLOWED_TOPICS = new Set([
  "Appointments",
  "Medical information",
  "Account & settings",
  "Messages",
  "Payments",
  "Other",
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/support
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!topic || !email || !subject || !message) {
      return NextResponse.json(
        { error: "Topic, email, subject, and message are all required." },
        { status: 400 },
      );
    }

    if (!ALLOWED_TOPICS.has(topic)) {
      return NextResponse.json(
        { error: "Invalid support topic selected." },
        { status: 400 },
      );
    }

    if (!EMAIL_REGEX.test(email) || email.length > 254) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 },
      );
    }

    if (subject.length > 200) {
      return NextResponse.json(
        { error: "Subject must be 200 characters or fewer." },
        { status: 400 },
      );
    }

    if (message.length > 5000) {
      return NextResponse.json(
        { error: "Message must be 5,000 characters or fewer." },
        { status: 400 },
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    const result = await sendSupportContactEmail({
      topic,
      senderEmail: email,
      senderName: profile?.full_name || user.user_metadata?.full_name || null,
      userId: user.id,
      subject,
      message,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to send support message." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { success: true, message: "Support message sent successfully." },
      { status: 200 },
    );
  } catch (err: any) {
    console.error("Support contact error:", err);
    return NextResponse.json(
      { error: err?.message || "Invalid request" },
      { status: 400 },
    );
  }
}
