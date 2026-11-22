'use client';

import { createContext, useContext } from 'react';
import type { MedicalRecordItem } from '@/data/patientsData';

export interface PatientDetailModalsApi {
  openAddNoteModal: (
    patientId: string,
    patientName: string,
    onSaved?: () => void,
  ) => void;
  openMessageModal: (
    patientName: string,
    patientAvatar?: string,
  ) => void;
  openRecordViewer: (record: MedicalRecordItem) => void;
}

const noopApi: PatientDetailModalsApi = {
  openAddNoteModal: () => {},
  openMessageModal: () => {},
  openRecordViewer: () => {},
};

export const PatientDetailModalsContext =
  createContext<PatientDetailModalsApi>(noopApi);

export function usePatientDetailModals(): PatientDetailModalsApi {
  return useContext(PatientDetailModalsContext);
}
