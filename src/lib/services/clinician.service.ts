import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export interface UpdateClinicianProfileDto {
  full_name?: string;
  phone?: string;
  avatar_url?: string;
}

export interface UpdateClinicianDto {
  full_name?: string;
  email?: string;
  phone?: string;
  specialty?: string;
  license_number?: string;
  experience_years?: string;
  qualifications?: string;
  default_meeting_link?: string;
  passport_url?: string;
}

export type UpdateMyClinicianDto = UpdateClinicianProfileDto & UpdateClinicianDto;

const PROFILE_SELECT =
  "id, full_name, phone, role, avatar_url, created_at, updated_at";
const CLINICIAN_SELECT =
  "id, full_name, email, phone, specialty, license_number, experience_years, qualifications, default_meeting_link, passport_url, created_at, updated_at";

export async function getCurrentClinicianProfile() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      `
      ${PROFILE_SELECT},
      clinicians (
        email,
        phone,
        full_name,
        specialty,
        license_number,
        experience_years,
        qualifications,
        default_meeting_link,
        passport_url,
        created_at,
        updated_at
      )
    `,
    )
    .eq("id", user.id)
    .single();

  if (profileError || !profile) return null;

  if (profile.role !== "admin") {
    throw new Error("Forbidden");
  }

  const clinicianRow = Array.isArray(profile.clinicians)
    ? (profile.clinicians[0] ?? null)
    : (profile.clinicians ?? null);

  return {
    id: profile.id,
    email: clinicianRow?.email ?? user.email ?? user.user_metadata?.email ?? null,
    email_verified: user.user_metadata?.email_verified ?? null,
    phone_verified: user.user_metadata?.phone_verified ?? null,
    full_name: clinicianRow?.full_name ?? profile.full_name,
    phone: clinicianRow?.phone ?? profile.phone,
    role: profile.role,
    avatar_url: profile.avatar_url,
    passport_url: clinicianRow?.passport_url ?? null,
    specialty: clinicianRow?.specialty ?? null,
    license_number: clinicianRow?.license_number ?? null,
    experience_years: clinicianRow?.experience_years ?? null,
    qualifications: clinicianRow?.qualifications ?? null,
    default_meeting_link: clinicianRow?.default_meeting_link ?? null,
    created_at: profile.created_at,
    updated_at: clinicianRow?.updated_at ?? profile.updated_at,
  };
}

export async function updateMyClinicianProfile(payload: UpdateMyClinicianDto) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Unauthorized");
  }

  const userId = user.id;

  const { data: existingProfile, error: roleError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (roleError || !existingProfile || existingProfile.role !== "admin") {
    throw new Error("Forbidden");
  }

  const {
    full_name,
    phone,
    avatar_url,
    email,
    specialty,
    license_number,
    experience_years,
    qualifications,
    default_meeting_link,
    passport_url,
  } = payload;

  const profilePatch: UpdateClinicianProfileDto = {};
  if (full_name !== undefined) profilePatch.full_name = full_name;
  if (phone !== undefined) profilePatch.phone = phone;
  if (avatar_url !== undefined) profilePatch.avatar_url = avatar_url;

  const clinicianPatch: UpdateClinicianDto = {};
  if (full_name !== undefined) clinicianPatch.full_name = full_name;
  if (email !== undefined) clinicianPatch.email = email;
  if (phone !== undefined) clinicianPatch.phone = phone;
  if (specialty !== undefined) clinicianPatch.specialty = specialty;
  if (license_number !== undefined) clinicianPatch.license_number = license_number;
  if (experience_years !== undefined) clinicianPatch.experience_years = experience_years;
  if (qualifications !== undefined) clinicianPatch.qualifications = qualifications;
  if (default_meeting_link !== undefined)
    clinicianPatch.default_meeting_link = default_meeting_link;
  if (passport_url !== undefined) clinicianPatch.passport_url = passport_url;

  let updatedProfile = null;
  if (Object.keys(profilePatch).length > 0) {
    const { data, error } = await supabase
      .from("profiles")
      .update(profilePatch)
      .eq("id", userId)
      .select(PROFILE_SELECT)
      .single();

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`);
    }
    updatedProfile = data;
  }

  let updatedClinician = null;
  if (Object.keys(clinicianPatch).length > 0) {
    // user-scoped client is rejected. The caller's admin role was
    // verified above, so the admin client is safe here.
    const adminClient = createAdminClient();
    const { data, error } = await adminClient
      .from("clinicians")
      .upsert(
        { id: userId, ...clinicianPatch },
        { onConflict: "id" },
      )
      .select(CLINICIAN_SELECT)
      .single();

    if (error) {
      throw new Error(`Failed to update clinician details: ${error.message}`);
    }
    updatedClinician = data;
  }

  if (!updatedProfile) {
    const { data, error } = await supabase
      .from("profiles")
      .select(PROFILE_SELECT)
      .eq("id", userId)
      .single();
    if (error) throw new Error(`Failed to fetch profile: ${error.message}`);
    updatedProfile = data;
  }

  if (!updatedClinician) {
    const { data, error } = await supabase
      .from("clinicians")
      .select(CLINICIAN_SELECT)
      .eq("id", userId)
      .single();
    if (error && error.code !== "PGRST116") {
      throw new Error(`Failed to fetch clinician details: ${error.message}`);
    }
    updatedClinician = data ?? null;
  }

  return {
    profile: updatedProfile,
    clinician: updatedClinician,
  };
}
