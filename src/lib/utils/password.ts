/**
 * Shared password validation — single source of truth used by:
 *  - Register page (step 2)
 *  - Reset-password (auth) page
 *  - ChangePasswordModal (user + doctor settings)
 *  - /api/auth/register route (server-side enforcement)
 *  - /api/auth/reset-password route (server-side enforcement)
 *
 * Rules (NIST-informed, pragmatic set):
 *  1. At least 8 characters
 *  2. At least one uppercase letter
 *  3. At least one number
 *  4. Not a commonly-breached password
 *  5. No leading/trailing whitespace
 */

/** Top commonly-breached passwords — reject these outright. */
const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password123', 'password1234', 'password12345',
  'passw0rd', 'p@ssw0rd', 'p@ssword', 'passwd', 'passw0rd1',
  '123456', '1234567', '12345678', '123456789', '1234567890',
  '12345', '1234', '123', '123123', '112233', '111111', '11111111',
  '000000', '00000000', '121212', '101010', '654321', '6543212',
  'abc123', 'abcd1234', 'qwerty', 'qwerty123', 'qwertyuiop', 'qwerty1',
  'azerty', 'qazwsx', '1q2w3e4r', '1qaz2wsx', '1q2w3e', 'qwe123',
  'letmein', 'letmein1', 'welcome', 'welcome1', 'welcome123', 'welcome2',
  'admin', 'admin123', 'admin1234', 'administrator', 'root', 'toor',
  'monkey', 'monkey123', 'dragon', 'dragon1', 'sunshine', 'princess',
  'princess1', 'kingdom', 'iloveyou', 'iloveyou1', 'lovely', 'loveyou',
  'trustno1', 'freedom', 'whatever', 'computer', 'microsoft', 'google',
  'facebook', 'twitter', 'instagram', 'linkedin', 'amazon', 'netflix',
  'soccer', 'football', 'baseball', 'hockey', 'jordan23', 'lakers',
  'summer', 'summer1', 'winter', 'spring', 'autumn', 'hello', 'hello123',
  'master', 'master123', 'ninja', 'mustang', 'shadow', 'superman',
  'batman', 'spiderman', 'pokemon', 'starwars', 'chocolate', 'cookie',
  'flower', 'garden', 'family', 'friend', 'secret', 'secret123',
  'asdf', 'asdfgh', 'asdfghjkl', 'zxcvbnm', 'zxcvbn', 'poiuyt',
  'zaq12wsx', '!@#$%^&*', 'aaaa1111', 'abcd123', 'aa123456',
  'duroms', 'duroms123', 'clinic', 'clinic123', 'doctor', 'doctor123',
  'patient', 'patient123', 'medical', 'medical123', 'hospital',
  'nurse', 'nurse123', 'health', 'health1', 'nigeria', 'lagos',
  'Password1', 'Password12', 'Password123', 'Welcome1', 'Welcome123',
  'Admin123', 'Passw0rd', 'P@ssw0rd', 'P@ssword1', 'Qwerty123',
  'Abc123456', 'Aa123456', 'Aa12345678', 'Aa@123456', 'Abc@1234',
  'A1234567', 'A12345678', 'Aa12345', 'Abc12345', 'Abc123456789',
]);

export interface PasswordCheck {
  id: 'length' | 'uppercase' | 'number' | 'common' | 'whitespace';
  label: string;
  passed: boolean;
}

export interface PasswordValidationResult {
  /** True only when every rule passes. */
  valid: boolean;
  /** Human-readable list of failed rules (empty when valid). */
  errors: string[];
  /** Per-rule results for live UI checklists. */
  checks: PasswordCheck[];
}

/**
 * Validate a password against the app's strength policy.
 * Pure function — safe on both client and server.
 */
export function validatePasswordStrength(password: string): PasswordValidationResult {
  const pw = password ?? '';

  const checks: PasswordCheck[] = [
    {
      id: 'length',
      label: 'At least 8 characters',
      passed: pw.length >= 8,
    },
    {
      id: 'uppercase',
      label: 'At least one uppercase letter (A–Z)',
      passed: /[A-Z]/.test(pw),
    },
    {
      id: 'number',
      label: 'At least one number (0–9)',
      passed: /[0-9]/.test(pw),
    },
    {
      id: 'common',
      label: 'Not a commonly used or breached password',
      passed:
        pw.length > 0 &&
        !COMMON_PASSWORDS.has(pw.toLowerCase()) &&
        !/^(.)\1+$/.test(pw), // e.g. "aaaaaaaa" / "11111111"
    },
    {
      id: 'whitespace',
      label: 'No leading or trailing spaces',
      passed: pw.length === 0 || (pw.trim() === pw && !pw.includes('  ')),
    },
  ];

  const failed = checks.filter((c) => !c.passed);

  const errorMessages: Record<string, string> = {
    length: 'Password must be at least 8 characters',
    uppercase: 'Password must contain at least one uppercase letter',
    number: 'Password must contain at least one number',
    common: 'This password is too common or easily guessed. Choose a stronger one',
    whitespace: 'Password cannot start or end with spaces',
  };

  return {
    valid: failed.length === 0,
    errors: failed.map((c) => errorMessages[c.id]),
    checks,
  };
}

/** Quick boolean check for API routes. */
export function isPasswordValid(password: string): boolean {
  return validatePasswordStrength(password).valid;
}
