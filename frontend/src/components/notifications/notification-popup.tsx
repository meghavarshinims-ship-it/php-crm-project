import * as React from 'react';
import { Bell, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useNotifications } from '@/hooks/use-notifications';
import { NotificationItem } from './notification-item';
import { useParams } from '@tanstack/react-router';
import LanguageSwitcher from "@/components/i18n-language-translator/LanguageSwitcher"
import { useTranslation } from "react-i18next"
import { useAuth } from '@/context/AuthContext'

export function NotificationPopup() {
  const [open, setOpen] = React.useState(false);


  const { company } = useAuth();
  if (company?.crm_type == 'admin') {
    return null;
  }

  const {
    notifications,
    unreadCount,
    isLoading,
    isFetching,
    hasMore,
    activeTab,
    setActiveTab,
    loadMore,
    markAsRead,
    markAllAsRead,
  } = useNotifications(open);
  const scrollAreaRef = React.useRef<HTMLDivElement>(null);

  // adapter to satisfy Tabs onValueChange signature (string) => void
  const handleSetActiveTab = (value: string) => setActiveTab(value as 'all' | 'unread');

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;

    if (isNearBottom && hasMore && !isLoading) {
      loadMore();
    }
  };

  const { identifier } = useParams({ strict: false });

  // Redirect to contact edit page and mark notification read
  const handleNotificationClick = (notification: any) => {
    try {
      // mark notification as read on the server
      markAsRead(notification.id);

      // close popup
      setOpen(false);

      const rd = notification.related_data ?? {};
      const relatedModel = notification.related_model ?? '';

      // Determine message type based on related_model
      let type = '';
      let contactId = null;
      let relatedId = null;

      if (relatedModel === 'EmailLog') {
        // Email notification
        type = 'email';
        contactId = rd.contact?.id ?? rd.contact_id ?? null;
        relatedId = rd.id ?? notification.related_model_id ?? null;
      } else if (relatedModel === 'MessageLog') {
        // SMS or WhatsApp - check type in related_data
        const messageType = (rd.type ?? '').toUpperCase();
        type = messageType === 'WHATSAPP' ? 'whatsapp' : 'sms';
        contactId = rd.loggable?.id ?? rd.loggable_id ?? null;
        relatedId = rd.id ?? notification.related_model_id ?? null;
      } else {
        // Fallback for other notification types - just close popup
        return;
      }

      if (!contactId || !relatedId) {
        // fallback: nothing to redirect to
        return;
      }

      // navigate
      window.location.href = `/${identifier}/contacts/edit/${contactId}?type=${encodeURIComponent(type)}&id=${encodeURIComponent(relatedId)}`;
    } catch (err) {
      // ensure popup still closes on error
      setOpen(false);
      console.error('Failed to handle notification click', err);
    }
  };
  const { t } = useTranslation()

  return (

    <Popover open={open} onOpenChange={setOpen}>
      <LanguageSwitcher />
      <PopoverTrigger asChild>

        <Button variant="ghost" size="icon" className="relative">
          <Bell className="!h-5 !w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center font-medium text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[95vw] sm:w-[420px] p-0" align="end">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold text-sm sm:text-lg">{t("notification.label_notification")}</h3>
          {unreadCount > 0 && (
            <Button
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs sm:text-sm"
              onClick={markAllAsRead}
            >
              {t("notification.mark_ad_read")}
            </Button>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={handleSetActiveTab} className="w-full">
          <TabsList className="w-full rounded-none border-b h-auto p-0">
            <TabsTrigger
              value="all"
              className={cn(
                'flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-[#ffffffb8]',
                'py-3 font-medium'
              )}
            >
              {t("notification.all")}
            </TabsTrigger>
            <TabsTrigger
              value="unread"
              className={cn(
                'flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-[#ffffffb8]',
                'py-3 font-medium'
              )}
            >
              {t("notification.unread")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="m-0">
            <ScrollArea
              className="h-[400px]"
              ref={scrollAreaRef}
              onScroll={handleScroll}
            >
              {((isLoading || isFetching) && notifications.length === 0) ? (
                <div className="flex flex-col items-center justify-center py-12 text-sm text-muted-foreground gap-2">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <span>Loading...</span>
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Bell className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-sm text-muted-foreground"> {t("notification.no_notification")}</p>
                </div>
              ) : (
                <>
                  {notifications.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      onClick={() => handleNotificationClick(notification)}
                    />
                  ))}
                  {isFetching && notifications.length > 0 && (
                    <div className="p-4 flex justify-center items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Loading more...</span>
                    </div>
                  )}
                </>
              )}
            </ScrollArea>
          </TabsContent>

          <TabsContent value="unread" className="m-0">
            <ScrollArea
              className="h-[400px]"
              onScroll={handleScroll}
            >
              {((isLoading || isFetching) && notifications.filter(n => !n.is_read).length === 0) ? (
                <div className="flex flex-col items-center justify-center py-12 text-sm text-muted-foreground gap-2">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <span>Loading...</span>
                </div>
              ) : notifications.filter(n => !n.is_read).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Bell className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-sm text-muted-foreground"> {t("notification.no_unread")}</p>
                </div>
              ) : (
                <>
                  {notifications
                    .filter(n => !n.is_read)
                    .map((notification) => (
                      <NotificationItem
                        key={notification.id}
                        notification={notification}
                        onClick={() => handleNotificationClick(notification)}
                      />
                    ))}
                  {isFetching && notifications.filter(n => !n.is_read).length > 0 && (
                    <div className="p-4 flex justify-center items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Loading more...</span>
                    </div>
                  )}
                </>
              )}
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </PopoverContent>
    </Popover>
  );
}