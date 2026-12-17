import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validatePasswordStrength } from "@/lib/utils/password";

// POST /api/auth/reset-password
// reset password for a verified Supabase recovery session (without current_password)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const password = typeof body.password === "string" ? body.password : "";

    if (!password) {
      return NextResponse.json(
        { error: "New password is required." },
        { status: 400 },
      );
    }

    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.errors[0] }, { status: 400 });
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        {
          error:
            "Your reset link session has expired or is invalid. Please request a new reset link.",
        },
        { status: 401 },
      );
    }

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status || 400 },
      );
    }

    // Sign out recovery session so the user logs in fresh with their new password
    await supabase.auth.signOut();

    return NextResponse.json(
      { message: "Password updated successfully." },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 },
    );
  }
}
