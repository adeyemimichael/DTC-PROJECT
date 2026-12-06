'use client';

import React from 'react';
import { Check, X as XIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { validatePasswordStrength } from '@/lib/utils/password';
import type { PasswordCheck } from '@/lib/utils/password';

interface PasswordChecklistProps {
  /** Current password value — validated live. */
  password: string;
  /** Validate function — defaults to the shared one. */
  validate?: (pw: string) => { valid: boolean; checks: PasswordCheck[] };
  /** Compact variant for modals. */
  compact?: boolean;
  className?: string;
}

/**
 * Live password rule checklist rendered under a password input.
 * Hidden until the user starts typing, then rules turn
 * green (pass) or red (fail) as the password evolves.
 */
export function PasswordChecklist({
  password,
  validate,
  compact = false,
  className,
}: PasswordChecklistProps) {
  if (!password) return null;

  const result = validate
    ? validate(password)
    : validatePasswordStrength(password);

  return (
    <ul
      className={cn(
        'space-y-1.5 mt-2',
        compact ? 'text-[11px]' : 'text-xs',
        className,
      )}
    >
      {result.checks.map((check) => {
        const passed = check.passed;
        return (
          <li
            key={check.id}
            className={cn(
              'flex items-center gap-1.5 transition-colors duration-150',
              passed ? 'text-emerald-600' : 'text-slate-400',
            )}
          >
            <span
              className={cn(
                'flex items-center justify-center w-3.5 h-3.5 rounded-full shrink-0',
                passed
                  ? 'bg-emerald-500/15 text-emerald-600'
                  : 'bg-rose-500/15 text-rose-500',
              )}
            >
              {passed ? (
                <Check className="w-2.5 h-2.5" strokeWidth={3} />
              ) : (
                <XIcon className="w-2.5 h-2.5" strokeWidth={3} />
              )}
            </span>
            <span
              className={cn(passed && 'line-through decoration-emerald-400/60')}
            >
              {check.label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
