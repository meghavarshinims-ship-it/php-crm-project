import axios from 'axios';

export interface Notification {
  id: number;
  title: string;
  description: string;
  type: string;
  related_model: string;
  related_model_id: number;
  created_by_user_id: number | null;
  assigned_to_user_id: number | null;
  related_data: any;
  is_read: boolean;
  is_updated: boolean;
  is_deleted: boolean;
  is_email_sent: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationsResponse {
  code: number;
  message: string;
  data: Notification[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    total_unread: number;
  };
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
}

export const getNotifications = async (params?: {
  page?: number;
  is_read?: 0 | 1;
  lang?: string;
}): Promise<NotificationsResponse> => {
  const { data } = await axios.get<NotificationsResponse>('/notifications', {
    params,
  });
  return data;
};

export const markNotificationAsRead = async (id: number): Promise<any> => {
  const { data } = await axios.patch(`/notifications/${id}/mark-as-read`);
  return data;
};

export const markAllNotificationsAsRead = async (): Promise<any> => {
  const { data } = await axios.post('/notifications/mark-all-as-read');
  return data;
};

export const getNotificationCount = async (): Promise<{ count: number }> => {
  const { data } = await axios.get<{ data: { count: number } }>('/notification-count');
  return data.data;
};