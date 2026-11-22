'use client';

import { createContext, useContext } from 'react';
import type { Service, ServiceInput } from '@/hooks/useServices';
import type { DayAvailability } from '@/hooks/useDoctorAvailability';

export interface DoctorSettingsModalsApi {
  openServiceModal: (
    service: Service | null,
    onSave: (
      service: Service | null,
      payload: ServiceInput,
    ) => Promise<{ success: boolean; error?: string }>,
    onDelete: (id: string) => Promise<{ success: boolean; error?: string }>,
  ) => void;
  openScheduleModal: (
    availability: DayAvailability[],
    onSave: (
      availability: DayAvailability[],
    ) => Promise<{ success: boolean }>,
  ) => void;
  openChangePasswordModal: () => void;
}

const noopApi: DoctorSettingsModalsApi = {
  openServiceModal: () => {},
  openScheduleModal: () => {},
  openChangePasswordModal: () => {},
};

export const DoctorSettingsModalsContext =
  createContext<DoctorSettingsModalsApi>(noopApi);

export function useDoctorSettingsModals(): DoctorSettingsModalsApi {
  return useContext(DoctorSettingsModalsContext);
}
