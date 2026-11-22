'use client';

import { useEffect, useState } from 'react';
import { useVitals } from '@/src/hooks/useVitals';
import { useUserMedicalModals } from '@/context/UserMedicalModalsContext';

/**
 * Auto-opens the vitals modal on first load when the user has no vitals.
 * Renders nothing itself — the modal is lifted to the user layout.
 */
export function OverviewClient() {
  const { hasVitals, isLoading } = useVitals();
  const { openVitalsModal } = useUserMedicalModals();
  const [hasDismissed, setHasDismissed] = useState(false);

  useEffect(() => {
    if (!isLoading && !hasVitals && !hasDismissed) {
      setHasDismissed(true); // prevent re-trigger
      openVitalsModal();
    }
  }, [isLoading, hasVitals, hasDismissed, openVitalsModal]);

  return null;
}
