/**
 * Validates an internal portal redirect path (`?next=...`) so login redirects
 * only stay within the user's authorized portal and prevent open redirects.
 */
export function sanitizePortalRedirect(
  nextParam: string | null | undefined,
  requiredPrefix: "/user/" | "/doctor/",
  fallback: string,
): string {
  if (!nextParam || typeof nextParam !== "string") return fallback;

  const trimmed = nextParam.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\r\n\\]/.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") return fallback;

    if (!parsed.pathname.startsWith(requiredPrefix)) {
      return fallback;
    }

    if (
      parsed.pathname.startsWith("/user/login") ||
      parsed.pathname.startsWith("/user/register") ||
      parsed.pathname.startsWith("/user/forgot-password") ||
      parsed.pathname === "/doctor/login"
    ) {
      return fallback;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
