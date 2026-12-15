import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "../../../../components/common/ResetPasswordForm";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  error?: string;
  error_description?: string;
  code?: string;
  token_hash?: string;
  type?: string;
}>;

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;

  // If a recovery link ever lands here directly, route verification through /api/auth/confirm
  if (params.token_hash && params.type) {
    const query = new URLSearchParams({
      token_hash: params.token_hash,
      type: params.type,
      next: "/user/reset-password",
    });
    redirect(`/api/auth/confirm?${query.toString()}`);
  }

  if (params.code) {
    const query = new URLSearchParams({
      code: params.code,
      next: "/user/reset-password",
    });
    redirect(`/api/auth/confirm?${query.toString()}`);
  }

  if (params.error) {
    return (
      <ResetPasswordForm
        isValidSession={false}
        errorMessage={
          params.error_description ||
          "This password reset link is invalid or has expired. Please request a new one."
        }
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <ResetPasswordForm
      isValidSession={Boolean(user)}
      errorMessage={
        user
          ? undefined
          : "This password reset link is invalid or has expired. Please request a new one."
      }
    />
  );
}
