import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizePortalRedirect } from "@/lib/utils/redirect";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value),
          );
        },
      },
    },
  );

  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: If you remove getClaims() and you use server-side rendering
  // with the Supabase client, your users may be randomly logged out.

  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  const role = user?.user_metadata?.role || "patient";
  const isAdmin = role === "admin";

  const pathname = request.nextUrl.pathname;

  const isDoctorRoute = pathname.startsWith("/doctor");
  const isUserRoute = pathname.startsWith("/user");

  const isDoctorAuthRoute = pathname === "/doctor/login";
  const isResetPasswordRoute = pathname.startsWith("/user/reset-password");
  const isUserAuthRoute =
    pathname.startsWith("/user/login") ||
    pathname.startsWith("/user/register") ||
    pathname.startsWith("/user/forgot-password");

  const isDoctorProtectedRoute = isDoctorRoute && !isDoctorAuthRoute;
  const isUserProtectedRoute =
    isUserRoute && !isUserAuthRoute && !isResetPasswordRoute;

  // Unauthenticated users trying to access protected routes
  if (!user) {
    if (isDoctorProtectedRoute) {
      const url = request.nextUrl.clone();
      url.pathname = "/doctor/login";
      url.search = "";
      url.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
      return NextResponse.redirect(url);
    }
    if (isUserProtectedRoute) {
      const url = request.nextUrl.clone();
      url.pathname = "/user/login";
      url.search = "";
      url.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
      return NextResponse.redirect(url);
    }
  }

  // Authenticated users
  if (user) {
    // If they are on an auth route, redirect to their intended destination or dashboard
    if (isDoctorAuthRoute || isUserAuthRoute) {
      const nextParam = request.nextUrl.searchParams.get("next");
      const targetPath = isAdmin
        ? sanitizePortalRedirect(nextParam, "/doctor/", "/doctor/doctors-overview")
        : sanitizePortalRedirect(nextParam, "/user/", "/user/overview");
      return NextResponse.redirect(new URL(targetPath, request.url));
    }

    // RBAC: Admin on patient route -> redirect to doctor dashboard
    if (isAdmin && isUserProtectedRoute) {
      const url = request.nextUrl.clone();
      url.pathname = "/doctor/doctors-overview";
      return NextResponse.redirect(url);
    }

    // RBAC: Patient on doctor route -> redirect to patient dashboard
    if (!isAdmin && isDoctorProtectedRoute) {
      const url = request.nextUrl.clone();
      url.pathname = "/user/overview";
      return NextResponse.redirect(url);
    }

    // Patient payment status check
    if (!isAdmin && isUserProtectedRoute) {
      const isPaymentRecoveryRoute = pathname === "/user/payment-recovery";
      const isConfirmRoute = pathname.startsWith("/user/confirm");

      const { data: patient } = await supabase
        .from("patients")
        .select("status")
        .eq("id", user.sub)
        .single();

      if (patient) {
        if (patient.status === "pending_payment") {
          if (!isPaymentRecoveryRoute && !isConfirmRoute) {
            const url = request.nextUrl.clone();
            url.pathname = "/user/payment-recovery";
            return NextResponse.redirect(url);
          }
        } else {
          // If they are active/inactive and try to access payment recovery, send to overview
          if (isPaymentRecoveryRoute) {
            const url = request.nextUrl.clone();
            url.pathname = "/user/overview";
            return NextResponse.redirect(url);
          }
        }
      }
    }
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is. If you're
  // creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse;
}
