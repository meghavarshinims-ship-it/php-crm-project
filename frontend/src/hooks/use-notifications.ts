import * as React from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import {
  getNotifications,
  getNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  type Notification,
} from '@/api/notifications';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';

export function useNotifications(fetchList: boolean = false) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = React.useState<'all' | 'unread'>('all');
  const [page, setPage] = React.useState(1);
  const [allNotifications, setAllNotifications] = React.useState<Notification[]>([]);
  const { i18n } = useTranslation();

  const isReadFilter = activeTab === 'unread' ? 0 : undefined;
  
  const lang = i18n.language;

  // Poll for notification count
  const { data: countData } = useQuery({
    queryKey: ['notification-count'],
    queryFn: getNotificationCount,
    refetchInterval: 30000,
  });

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['notifications', page, isReadFilter, lang],
    queryFn: () => getNotifications({ page, is_read: isReadFilter as 0 | 1 | undefined, lang }),
    enabled: fetchList,
    placeholderData: keepPreviousData,
  });

  // Whenever tab or language changes, reset paging. 
  // We rely on the useQuery dependency array to trigger fetches.
  React.useEffect(() => {
    if (!fetchList) return;
    setPage(1);
    // Note: We don't manually clear allNotifications here anymore. 
    // The data-sync useEffect below will handle overwriting or appending.
    // This avoids the 'No notifications' flash when cache is already available.
  }, [activeTab, i18n.language, fetchList]);

  React.useEffect(() => {
    if (data?.data) {
      if (page === 1) {
        setAllNotifications(data.data);
      } else {
        // Only append if the data matches the requested page
        if (data.meta.current_page === page) {
          setAllNotifications((prev) => {
            // Append new page items while avoiding duplicates
            const existingIds = new Set(prev.map((n) => n.id));
            const itemsToAdd = data.data.filter((n) => !existingIds.has(n.id));
            return [...prev, ...itemsToAdd];
          });
        }
      }
    }
  }, [data, page]);

  React.useEffect(() => {
    // when activeTab switches, ensure page resets to 1 and we clear accumulated notifications
    if (page !== 1) {
      setPage(1);
    }
  }, [activeTab]); // keep this in case external calls change activeTab

  const unreadCount = countData?.count ?? data?.meta?.total_unread ?? 0;
  const hasMore = data ? data.meta.current_page < data.meta.last_page : false;

  const chatUnreadCount = (data?.data || []).filter((item: any) => item.related_model === 'MessageLog').length;
  const emailUnreadCount = (data?.data || []).filter((item: any) => item.related_model === 'EmailLog').length;

  const markAsReadMutation = useMutation({
    mutationFn: markNotificationAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notification-count'] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notification-count'] });
      toast.success('All notifications marked as read', { duration: 1500 });
    },
    onError: () => {
      toast.error('Failed to mark all notifications as read', { duration: 2000 });
    },
  });

  const loadMore = React.useCallback(() => {
    if (hasMore && !isLoading && !isFetching) {
      setPage((prev) => prev + 1);
    }
  }, [hasMore, isLoading, isFetching]);

  const markAsRead = React.useCallback(
    (id: number) => {
      markAsReadMutation.mutate(id);
    },
    [markAsReadMutation]
  );

  const markAllAsRead = React.useCallback(() => {
    markAllAsReadMutation.mutate();
  }, [markAllAsReadMutation]);

  return {
    notifications: allNotifications,
    unreadCount,
    isLoading,
    isFetching,
    hasMore,
    activeTab,
    setActiveTab,
    loadMore,
    markAsRead,
    markAllAsRead,
    emailUnreadCount,
    chatUnreadCount
  };
}