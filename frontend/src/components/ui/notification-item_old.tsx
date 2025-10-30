import * as React from 'react';
import { cn } from '@/lib/utils';
import { Mail, MessageSquare, Phone } from 'lucide-react';
import type { Notification } from '@/api/notifications';
import { formatDistanceToNow } from 'date-fns';

interface NotificationItemProps {
  notification: Notification;
  onClick?: () => void;
}

export function NotificationItem({ notification, onClick }: NotificationItemProps) {
  const getIcon = () => {
    if (notification.title.toLowerCase().includes('email')) {
      return <Mail className="h-4 w-4" />;
    }
    if (notification.title.toLowerCase().includes('whatsapp')) {
      return <MessageSquare className="h-4 w-4" />;
    }
    if (notification.title.toLowerCase().includes('sms')) {
      return <Phone className="h-4 w-4" />;
    }
    return <Mail className="h-4 w-4" />;
  };

  const getTimeAgo = () => {
    try {
      return formatDistanceToNow(new Date(notification.created_at), { addSuffix: true });
    } catch {
      return notification.created_at;
    }
  };

  const stripHtml = (html: string) => {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };

  return (
    <div
      className={cn(
        'flex items-start gap-3 p-4 cursor-pointer hover:bg-muted/50 transition-colors border-b last:border-b-0',
        !notification.is_read && 'bg-muted/30'
      )}
      onClick={onClick}
    >
      <div className="relative flex-shrink-0">
        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
          {getIcon()}
        </div>
        {notification.related_model === 'MessageLog' && (
          <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-background border-2 border-background flex items-center justify-center">
            {notification.title.toLowerCase().includes('whatsapp') && (
              <MessageSquare className="h-3 w-3 text-green-600" />
            )}
            {notification.title.toLowerCase().includes('email') && (
              <Mail className="h-3 w-3 text-primary" />
            )}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium text-sm line-clamp-1">{notification.title}</p>
          <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">
            {getTimeAgo()}
          </span>
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
          {stripHtml(notification.description)}
        </p>
      </div>
    </div>
  );
}