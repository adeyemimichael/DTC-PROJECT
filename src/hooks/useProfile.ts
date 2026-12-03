import { useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';

export interface UserProfile {
  id: string;
  full_name?: string | null;
  phone?: string | null;
  role: string;
  avatar_url?: string | null;
  email?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  blood_group?: string | null;
  address?: string | null;
  next_of_kin_name?: string | null;
  next_of_kin_phone?: string | null;
  next_of_kin_relationship?: string | null;
  passport_url?: string | null;
  status?: string | null;
  specialty?: string | null;
  license_number?: string | null;
  experience_years?: string | null;
  qualifications?: string | null;
  default_meeting_link?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface UpdateProfileInput {
  full_name?: string;
  phone?: string;
  avatar_url?: string;
  email?: string;
  date_of_birth?: string | null;
  gender?: "male" | "female" | "other" | string | null;
  blood_group?: string | null;
  address?: string | null;
  next_of_kin_name?: string | null;
  next_of_kin_phone?: string | null;
  next_of_kin_relationship?: string | null;
  passport_url?: string | null;
  specialty?: string | null;
  license_number?: string | null;
  experience_years?: string | null;
  qualifications?: string | null;
  default_meeting_link?: string | null;
}

export function useProfile(target?: "patient" | "clinician") {
  const pathname = usePathname();
  const resolvedTarget =
    target ?? (pathname?.startsWith('/doctor') ? 'clinician' : 'patient');
  const endpoint =
    resolvedTarget === 'clinician' ? '/api/clinicians/me' : '/api/patients/me';

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch user profile');
      }

      setProfile(result.data || null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred while fetching profile';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [endpoint]);

  const updateProfile = async (
    input: UpdateProfileInput
  ): Promise<{ success: boolean; data?: Partial<UserProfile>; error?: string }> => {
    try {
      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      });

      const result = await response.json();

      if (!response.ok) {
        return { success: false, error: result.error || 'Failed to update profile' };
      }

      const {
        profile: updatedProfileRow,
        patient: updatedPatientRow,
        clinician: updatedClinicianRow,
      } = result.data || {};
      const flattenedUpdated: Partial<UserProfile> = {
        ...(updatedProfileRow || {}),
        ...(updatedPatientRow || {}),
        ...(updatedClinicianRow || {}),
      };

      setProfile((prev) => (prev ? { ...prev, ...flattenedUpdated } : null));
      return { success: true, data: flattenedUpdated };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred while updating profile';
      return { success: false, error: message };
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return {
    profile,
    isLoading,
    error,
    fetchProfile,
    updateProfile,
  };
}

