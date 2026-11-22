'use client';

import { createContext, useContext } from 'react';
import type { MedicalDocument } from '@/hooks';

export interface UserMedicalModalsApi {
  openVitalsModal: () => void;
  openDocumentViewer: (document: MedicalDocument) => void;
}

const noopApi: UserMedicalModalsApi = {
  openVitalsModal: () => {},
  openDocumentViewer: () => {},
};

export const UserMedicalModalsContext =
  createContext<UserMedicalModalsApi>(noopApi);

export function useUserMedicalModals(): UserMedicalModalsApi {
  return useContext(UserMedicalModalsContext);
}
