"use client";

import { Bell, LogOut, Menu } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import toast from "react-hot-toast";
import { useProfile } from "@/hooks";
import { useNotifications } from "@/hooks/useNotifications";
import { getSignedUrl } from "@/lib/utils/storage";
import { useEffect, useState } from "react";

interface DashboardHeaderProps {
  onMenuToggle?: () => void;
}

export function DashboardHeader({ onMenuToggle }: DashboardHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, isLoading } = useProfile();
  const { unreadCount } = useNotifications({ limit: 1 });
  const [avatarSignedUrl, setAvatarSignedUrl] = useState<string | null>(null);
  const notificationsHref = pathname.startsWith("/doctor")
    ? "/doctor/notifications"
    : "/user/notifications";
  const isNotificationsActive = pathname.includes("/notifications");

  // Generate signed URL for passport if it exists (private bucket)
  useEffect(() => {
    if (profile?.passport_url) {
      getSignedUrl('passports', profile.passport_url).then(setAvatarSignedUrl);
    } else {
      setAvatarSignedUrl(null);
    }
  }, [profile?.passport_url]);

  const getHeaderTitle = (path: string) => {
    if (path.includes("overview")) return "Overview";
    if (path.includes("appointments")) return "Appointments";
    if (path.includes("patients")) return "Patients";
    if (path.includes("messages")) return "Messages";
    if (path.includes("medical-info")) return "Medical Info";
    if (path.includes("my-uploads")) return "My Uploads";
    if (path.includes("notifications")) return "Notifications";
    if (path.includes("payments")) return "Payments";
    if (path.includes("settings")) return "Settings";
    if (path.includes("help")) return "Help";
    return "Dashboard";
  };

  const logout = async () => {
    const toastId = toast.loading("Logging out...");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "An error occurred while logging out. Please try again.",
        );
      }
      toast.success("Logged out successfully!", { id: toastId });
      router.replace("/user/login");
    } catch (err: any) {
      toast.error(
        err.message || "An error occurred while logging out. Please try again.",
        { id: toastId },
      );
    }
  };


  const avatarSrc = avatarSignedUrl || profile?.avatar_url || null;
  const userDisplayName = profile?.full_name || null;

  return (
    <header className="fixed top-0 left-0 right-0 h-16 lg:h-20 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 z-50">
      <div className="flex items-center">
        <button
          onClick={onMenuToggle}
          className="p-2 -ml-2 mr-2 text-slate-500 hover:text-primary-deepblue md:hidden rounded-lg hover:bg-slate-50 cursor-pointer"
        >
          <Menu className="h-6 w-6" />
        </button>
        <h1 className="text-lg lg:text-xl font-bold text-gray-900 tracking-tight font-sans">
          {getHeaderTitle(pathname)}
        </h1>
      </div>

      <div className="flex items-center gap-4 lg:gap-6">
        {/* User Account avatar slot */}
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 lg:h-10 lg:w-10 rounded-full overflow-hidden relative border border-slate-200 bg-slate-100 shrink-0">
            {isLoading ? (
              <div className="h-full w-full rounded-full bg-slate-200 animate-pulse" />
            ) : avatarSrc ? (
              <Image
                src={avatarSrc}
                alt={userDisplayName ?? "User avatar"}
                fill
                className="object-cover"
              />
            ) : (
              <div className="h-full w-full rounded-full bg-slate-100" />
            )}
          </div>
          <span className="hidden sm:inline-block text-xs font-semibold text-slate-700">
            {isLoading ? (
              <span className="inline-block h-3 w-20 rounded bg-slate-200 animate-pulse align-middle" />
            ) : (
              userDisplayName ?? "\u00A0"
            )}
          </span>
        </div>
        <Link
          href={notificationsHref}
          aria-label={
            unreadCount > 0
              ? `Notifications (${unreadCount} unread)`
              : "Notifications"
          }
          className={`relative p-2 rounded-full transition-colors duration-200 cursor-pointer ${
            isNotificationsActive
              ? "bg-secondary-blue !text-primary-blue"
              : "!text-slate-500 hover:!text-gray-900 hover:bg-slate-50"
          }`}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-primary-red text-white text-[10px] font-bold leading-4 text-center ring-2 ring-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>

        <button
          onClick={logout}
          aria-label="Logout"
          className="relative p-2 text-primary-red hover:text-[#d80300] rounded-full transition-colors duration-200 cursor-pointer"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
