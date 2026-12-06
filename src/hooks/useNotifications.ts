'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface NotificationItem {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  related_table: string | null;
  related_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasMore: boolean;
}

export interface UseNotificationsOptions {
  limit?: number;
  unreadOnly?: boolean;
  autoFetch?: boolean;
}

const NOTIFICATIONS_SYNC_EVENT = 'dtc:notifications-updated';

function broadcastNotificationsUpdated(sourceId: symbol) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(NOTIFICATIONS_SYNC_EVENT, { detail: { sourceId } }),
    );
  }
}

export function useNotifications(options: UseNotificationsOptions = {}) {
  const { limit = 20, unreadOnly = false, autoFetch = true } = options;

  const instanceIdRef = useRef<symbol>(Symbol('useNotifications'));
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [pagination, setPagination] = useState<NotificationPagination>({
    page: 1,
    limit,
    total: 0,
    pages: 1,
    hasMore: false,
  });
  const [isLoading, setIsLoading] = useState<boolean>(autoFetch);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const buildUrl = useCallback(
    (targetPage: number, targetLimit = limit) => {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: String(targetLimit),
      });
      if (unreadOnly) {
        params.set('unread', 'true');
      }
      return `/api/notifications?${params.toString()}`;
    },
    [limit, unreadOnly],
  );

  const fetchNotifications = useCallback(
    async (fetchOptions?: {
      page?: number;
      limitOverride?: number;
      append?: boolean;
      silent?: boolean;
    }) => {
      const targetPage = fetchOptions?.page ?? 1;
      const targetLimit = fetchOptions?.limitOverride ?? limit;
      const append = fetchOptions?.append ?? false;
      const silent = fetchOptions?.silent ?? false;

      if (append) {
        setIsLoadingMore(true);
      } else if (!silent) {
        setIsLoading(true);
      }
      setError(null);

      try {
        const res = await fetch(buildUrl(targetPage, targetLimit));
        if (!res.ok) {
          throw new Error('Failed to fetch notifications');
        }

        const json = await res.json();
        const incoming: NotificationItem[] = Array.isArray(json.data)
          ? json.data
          : [];

        setNotifications((prev) => {
          if (!append) return incoming;
          const seen = new Set(prev.map((item) => item.id));
          return [...prev, ...incoming.filter((item) => !seen.has(item.id))];
        });

        if (typeof json.unreadCount === 'number') {
          setUnreadCount(json.unreadCount);
        }

        if (json.pagination) {
          setPagination({
            page: json.pagination.page ?? targetPage,
            limit: json.pagination.limit ?? targetLimit,
            total: json.pagination.total ?? incoming.length,
            pages: json.pagination.pages ?? 1,
            hasMore: Boolean(json.pagination.hasMore),
          });
        }
      } catch (err: any) {
        setError(err?.message || 'Failed to fetch notifications');
      } finally {
        if (append) {
          setIsLoadingMore(false);
        } else if (!silent) {
          setIsLoading(false);
        }
      }
    },
    [buildUrl, limit],
  );

  useEffect(() => {
    if (autoFetch) {
      void fetchNotifications({ page: 1 });
    }
  }, [autoFetch, fetchNotifications]);

  useEffect(() => {
    const handleSync = (event: Event) => {
      const customEvent = event as CustomEvent<{ sourceId?: symbol }>;
      if (customEvent.detail?.sourceId === instanceIdRef.current) {
        return;
      }
      // Refresh currently loaded window silently when another component updates read status
      const loadedWindow = Math.max(limit, notifications.length);
      void fetchNotifications({
        page: 1,
        limitOverride: Math.min(100, loadedWindow),
        silent: true,
      });
    };

    window.addEventListener(NOTIFICATIONS_SYNC_EVENT, handleSync);
    return () => {
      window.removeEventListener(NOTIFICATIONS_SYNC_EVENT, handleSync);
    };
  }, [fetchNotifications, limit, notifications.length]);

  const loadMore = useCallback(async () => {
    if (isLoading || isLoadingMore || !pagination.hasMore) return;
    await fetchNotifications({
      page: pagination.page + 1,
      append: true,
    });
  }, [fetchNotifications, isLoading, isLoadingMore, pagination.hasMore, pagination.page]);

  const goToPage = useCallback(
    async (targetPage: number) => {
      if (targetPage < 1 || targetPage > pagination.pages) return;
      await fetchNotifications({ page: targetPage, append: false });
    },
    [fetchNotifications, pagination.pages],
  );

  const markAsRead = useCallback(
    async (id: string) => {
      let didMarkUnread = false;

      setNotifications((prev) =>
        prev.map((n) => {
          if (n.id === id && !n.is_read) {
            didMarkUnread = true;
            return { ...n, is_read: true };
          }
          return n;
        }),
      );

      if (didMarkUnread) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      try {
        const res = await fetch(`/api/notifications/${id}/read`, {
          method: 'PUT',
        });
        if (!res.ok) {
          throw new Error('Failed to mark notification as read');
        }
        broadcastNotificationsUpdated(instanceIdRef.current);
      } catch (err: any) {
        console.error('Error marking notification as read:', err);
        void fetchNotifications({ page: 1, silent: true });
      }
    },
    [fetchNotifications],
  );

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);

    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
      });
      if (!res.ok) {
        throw new Error('Failed to mark all as read');
      }
      broadcastNotificationsUpdated(instanceIdRef.current);
    } catch (err: any) {
      console.error('Error marking all notifications as read:', err);
      void fetchNotifications({ page: 1, silent: true });
    }
  }, [fetchNotifications]);

  return {
    notifications,
    unreadCount,
    pagination,
    isLoading,
    isLoadingMore,
    error,
    refresh: fetchNotifications,
    loadMore,
    goToPage,
    markAsRead,
    markAllAsRead,
  };
}
