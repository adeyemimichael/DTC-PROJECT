'use client';

import { createContext, useContext } from 'react';
import type { MedicalDocument } from '@/hooks';
import type { MedicalRecordItem } from '@/data/patientsData';

export interface UserMedicalModalsApi {
  openVitalsModal: () => void;
  openDocumentViewer: (document: MedicalDocument) => void;
  /** Opens the shared RecordViewerModal for a patient-uploaded file. */
  openUploadViewer: (record: MedicalRecordItem) => void;
}

const noopApi: UserMedicalModalsApi = {
  openVitalsModal: () => {},
  openDocumentViewer: () => {},
  openUploadViewer: () => {},
};

export const UserMedicalModalsContext =
  createContext<UserMedicalModalsApi>(noopApi);

export function useUserMedicalModals(): UserMedicalModalsApi {
  return useContext(UserMedicalModalsContext);
}
