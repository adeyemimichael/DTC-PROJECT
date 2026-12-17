import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /auth/confirm
// Official Supabase SSR token_hash / PKCE code verification endpoint
export async function GET(request: NextRequest) {
  const { searchParams, origin, host } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const authError = searchParams.get("error");
  const authErrorDescription = searchParams.get("error_description");

  const defaultNext =
    type === "recovery" ? "/user/reset-password" : "/user/overview";

  // Keep "next" only when it points to this site
  const target = URL.parse(searchParams.get("next") ?? defaultNext, origin);
  const next =
    target &&
    ["http:", "https:"].includes(target.protocol) &&
    target.host === host &&
    !target.pathname.startsWith("//")
      ? `${target.pathname}${target.search}${target.hash}`
      : defaultNext;

  const errorPath = (reason: string, description?: string | null) => {
    const params = new URLSearchParams({ error: reason });
    if (description) params.set("error_description", description);
    return `/user/reset-password?${params.toString()}`;
  };

  if (authError) {
    redirect(errorPath(authError, authErrorDescription));
  }

  const supabase = await createClient();

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      redirect(next);
    }
    redirect(errorPath("invalid_or_expired", error.message));
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      redirect(next);
    }
    redirect(errorPath("invalid_or_expired", error.message));
  }

  redirect(errorPath("missing_token"));
}
