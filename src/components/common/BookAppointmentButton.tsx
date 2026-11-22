'use client';

import * as React from 'react';
import { Button, ButtonProps } from '@/components/ui';
import { useAppointmentModals } from '@/context/AppointmentModalsContext';

export interface BookAppointmentButtonProps extends ButtonProps {
  children?: React.ReactNode;
}

export function BookAppointmentButton({ className, children, disabled, onClick, ...props }: BookAppointmentButtonProps) {
  const { openBookingModal } = useAppointmentModals();
  const isDisabled = disabled ?? false;

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
    if (!event.defaultPrevented) {
      openBookingModal();
    }
  };

  return (
    <Button
      disabled={isDisabled}
      onClick={handleClick}
      className={className}
      {...props}
    >
      {children}
    </Button>
  );
}
