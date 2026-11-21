'use client';

import { createContext, useContext } from 'react';

export interface UserSettingsModalsApi {
  openChangePasswordModal: () => void;
  openDeleteAccountModal: () => void;
}

const noopApi: UserSettingsModalsApi = {
  openChangePasswordModal: () => {},
  openDeleteAccountModal: () => {},
};

export const UserSettingsModalsContext =
  createContext<UserSettingsModalsApi>(noopApi);

export function useUserSettingsModals(): UserSettingsModalsApi {
  return useContext(UserSettingsModalsContext);
}
