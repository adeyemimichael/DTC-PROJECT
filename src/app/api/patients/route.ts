import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { computeAppointmentSummary } from "@/lib/utils/appointmentSummary";

export async function GET(request: Request) {
  const supabase = await createClient();

  try {
    // 1. Authenticate the user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Fetch the requesting user's role to verify permissions
    const { data: requestorProfile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const isAdmin = requestorProfile?.role === "admin";

    // 3. Authorization check
    if (!isAdmin) {
      return NextResponse.json(
        { error: "Forbidden: Admins only" },
        { status: 403 },
      );
    }

    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get("id");

    // 4. Fetch profiles that strictly have a patient record (all or single ?id=...)
    let query = supabase.from("profiles").select(`
        id,
        full_name,
        phone,
        role,
        avatar_url,
        created_at,
        updated_at,
        patients!inner (
          date_of_birth,
          gender,
          address,
          blood_group,
          next_of_kin_name,
          next_of_kin_phone,
          next_of_kin_relationship,
          passport_url,
          status,
          appointments (
            id,
            scheduled_at,
            status
          )
        )
      `);

    if (patientId) {
      query = query.eq("id", patientId);
    }

    const { data: profilesWithPatients, error: fetchError } = await query;

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    // 5. Flatten the data structure & compute visit summary from appointments
    const flattenedPatients = profilesWithPatients.map((profile) => {
      const patientData = Array.isArray(profile.patients)
        ? profile.patients[0]
        : profile.patients;

      const { patients, ...profileDetails } = profile;
      const { appointments = [], ...patientDetails } = (patientData || {}) as Record<
        string,
        any
      >;
      const visitSummary = computeAppointmentSummary(appointments);

      return {
        ...profileDetails,
        ...patientDetails,
        ...visitSummary,
      };
    });

    if (patientId) {
      if (flattenedPatients.length === 0) {
        return NextResponse.json(
          { error: "Patient not found" },
          { status: 404 },
        );
      }

      return NextResponse.json({ data: flattenedPatients[0] }, { status: 200 });
    }

    return NextResponse.json({ data: flattenedPatients }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
