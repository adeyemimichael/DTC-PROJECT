'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  Calendar,
  CreditCard,
  HeartPulse,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { useNotifications, type NotificationItem } from '@/hooks/useNotifications';

type FilterTab = 'all' | 'unread';

interface NotificationsCenterProps {
  isDoctor?: boolean;
}

interface NotificationGroup {
  key: string;
  label: string;
  items: NotificationItem[];
}

function getDateGroupMeta(dateString: string): { key: string; label: string } {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return { key: 'unknown', label: 'Earlier' };
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  const targetDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (targetDay.getTime() === startOfToday.getTime()) {
    return { key: 'today', label: 'Today' };
  }

  if (targetDay.getTime() === startOfYesterday.getTime()) {
    return { key: 'yesterday', label: 'Yesterday' };
  }

  const label = targetDay.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: targetDay.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });

  return {
    key: `${targetDay.getFullYear()}-${targetDay.getMonth()}-${targetDay.getDate()}`,
    label,
  };
}

function formatNotificationTime(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  const targetDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (targetDay.getTime() === startOfToday.getTime()) {
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes} min ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
  }

  const timeFormatted = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  if (targetDay.getTime() === startOfYesterday.getTime()) {
    return `Yesterday, ${timeFormatted}`;
  }

  const dateFormatted = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  return `${dateFormatted}, ${timeFormatted}`;
}

function getNotificationMeta(
  note: NotificationItem,
  isDoctor: boolean,
): {
  icon: React.ReactNode;
  actionLabel: string;
  href: string;
} {
  const basePrefix = isDoctor ? '/doctor' : '/user';

  switch (note.type) {
    case 'appointment_booked':
    case 'appointment_confirmed':
    case 'appointment_cancelled':
    case 'appointment_declined':
    case 'appointment_completed':
    case 'appointment_upcoming':
      return {
        icon: <Calendar className="h-4 w-4 text-primary-gray" />,
        actionLabel: 'View appointment',
        href:
          note.related_table === 'appointments' && note.related_id
            ? `${basePrefix}/appointments/${note.related_id}`
            : `${basePrefix}/appointments`,
      };

    case 'new_document':
      return {
        icon: <HeartPulse className="h-4 w-4 text-primary-gray" />,
        actionLabel: 'View medical info',
        href: isDoctor ? '/doctor/patients' : '/user/medical-info',
      };

    case 'new_upload':
      return {
        icon: <FileText className="h-4 w-4 text-primary-gray" />,
        actionLabel: isDoctor ? 'View patient uploads' : 'View uploads',
        href:
          note.related_table === 'appointments' && note.related_id
            ? `${basePrefix}/appointments/${note.related_id}`
            : isDoctor
              ? '/doctor/patients'
              : '/user/my-uploads',
      };

    case 'payment_success':
      return {
        icon: <CreditCard className="h-4 w-4 text-primary-gray" />,
        actionLabel: 'View payment',
        href: `${basePrefix}/payments`,
      };

    case 'welcome':
      return {
        icon: <CheckCircle2 className="h-4 w-4 text-primary-gray" />,
        actionLabel: 'Go to overview',
        href: isDoctor ? '/doctor/doctors-overview' : '/user/overview',
      };

    default:
      return {
        icon: <Bell className="h-4 w-4 text-primary-gray" />,
        actionLabel: 'View details',
        href: isDoctor ? '/doctor/doctors-overview' : '/user/overview',
      };
  }
}

export function NotificationsCenter({ isDoctor = false }: NotificationsCenterProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const {
    notifications,
    unreadCount,
    pagination,
    isLoading,
    isLoadingMore,
    error,
    refresh,
    loadMore,
    markAsRead,
    markAllAsRead,
  } = useNotifications({
    limit: 15,
    unreadOnly: activeTab === 'unread',
  });

  const groupedNotifications = useMemo<NotificationGroup[]>(() => {
    const groupsMap = new Map<string, NotificationGroup>();

    for (const note of notifications) {
      const { key, label } = getDateGroupMeta(note.created_at);
      const existing = groupsMap.get(key);
      if (existing) {
        existing.items.push(note);
      } else {
        groupsMap.set(key, { key, label, items: [note] });
      }
    }

    return Array.from(groupsMap.values());
  }, [notifications]);

  const handleMarkAll = async () => {
    if (unreadCount === 0 || isMarkingAll) return;
    setIsMarkingAll(true);
    try {
      await markAllAsRead();
    } finally {
      setIsMarkingAll(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl md:text-2xl font-bold text-black tracking-tight">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-secondary-lightred text-primary-red">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="text-sm text-primary-gray mt-1">
            {isDoctor
              ? 'Stay up to date with patient bookings and schedule changes.'
              : 'Stay up to date with your appointments and health updates.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleMarkAll}
          disabled={unreadCount === 0 || isMarkingAll || isLoading}
          className="self-start sm:self-auto bg-white hover:bg-slate-50 text-black border border-slate-200 px-4 py-2 rounded-xl text-sm font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isMarkingAll ? 'Marking...' : 'Mark all as read'}
        </button>
      </div>

      {/* Filter Tabs & Status Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="inline-flex items-center bg-slate-200/75 p-1 rounded-full self-start"
          role="tablist"
          aria-label="Filter notifications"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            onClick={() => setActiveTab('all')}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'all'
                ? 'bg-white text-black shadow-xs'
                : 'text-slate-600 hover:text-black'
            }`}
          >
            All notifications
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'unread'}
            onClick={() => setActiveTab('unread')}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'unread'
                ? 'bg-white text-black shadow-xs'
                : 'text-slate-600 hover:text-black'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <p className="text-xs font-medium text-slate-500">
          {pagination.total === 0
            ? activeTab === 'unread'
              ? 'No unread notifications'
              : 'Showing your latest updates'
            : `Showing ${notifications.length} of ${pagination.total} ${
                activeTab === 'unread' ? 'unread ' : ''
              }${pagination.total === 1 ? 'update' : 'updates'}`}
        </p>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-12 flex flex-col items-center justify-center text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-primary-blue mb-2" />
          <p className="text-sm font-medium">Loading notifications...</p>
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-10 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-primary-red mx-auto" />
          <p className="text-sm font-medium text-slate-800">{error}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center px-4 py-2 rounded-xl bg-secondary-blue text-primary-blue text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : groupedNotifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
            <Bell className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-black">
            {activeTab === 'unread' ? 'You are all caught up' : 'No notifications yet'}
          </h2>
          <p className="text-sm text-primary-gray mt-1 max-w-sm mx-auto">
            {activeTab === 'unread'
              ? 'Every notification has been read. Switch to "All notifications" to review past updates.'
              : 'Updates about your appointments, payments, and medical documents will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedNotifications.map((group) => (
            <section key={group.key} className="space-y-2.5">
              {/* Group Label */}
              <div className="flex items-center gap-2 px-0.5">
                <h2 className="text-sm font-semibold text-slate-700">
                  {group.label}
                </h2>
                <span className="text-xs font-medium text-slate-400">
                  {group.items.length}
                </span>
              </div>

              {/* Notification Rows Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden divide-y divide-slate-200/70">
                {group.items.map((note) => {
                  const meta = getNotificationMeta(note, isDoctor);
                  const isUnread = !note.is_read;

                  return (
                    <div
                      key={note.id}
                      onClick={() => {
                        if (isUnread) void markAsRead(note.id);
                      }}
                      className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors ${
                        isUnread
                          ? 'bg-[#FFDFDF]/45 hover:bg-[#FFDFDF]/65 cursor-pointer'
                          : 'bg-white hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                          {meta.icon}
                        </div>

                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-black leading-snug">
                            {note.title}
                          </h3>
                          {note.message && (
                            <p className="text-sm text-primary-gray mt-0.5 leading-relaxed">
                              {note.message}
                            </p>
                          )}
                          <Link
                            href={meta.href}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isUnread) void markAsRead(note.id);
                            }}
                            className="inline-block mt-1.5 text-xs font-semibold !text-[#b91c1c] hover:!text-primary-red hover:underline"
                          >
                            {meta.actionLabel}
                          </Link>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0 pt-0.5">
                        <span className="text-xs text-slate-500 whitespace-nowrap font-normal">
                          {formatNotificationTime(note.created_at)}
                        </span>
                        {isUnread && (
                          <span
                            className="w-2 h-2 rounded-full bg-primary-red"
                            title="Unread"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          {pagination.hasMore && (
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={isLoadingMore}
                className="bg-white hover:bg-slate-50 text-black border border-slate-200 px-5 py-2.5 rounded-xl text-sm font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
              >
                {isLoadingMore && <Loader2 className="h-4 w-4 animate-spin text-primary-blue" />}
                {isLoadingMore ? 'Loading more...' : 'Load more notifications'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
