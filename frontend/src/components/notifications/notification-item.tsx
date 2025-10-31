import { cn } from '@/lib/utils';
import type { Notification } from '@/api/notifications';
import { formatDistanceToNow } from 'date-fns';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import React from 'react';
interface NotificationItemProps {
  notification: Notification;
  onClick?: () => void;
}

export function NotificationItem({ notification, onClick }: NotificationItemProps) {
  const [avatarError, setAvatarError] = React.useState(false);

  const getAvatar = () => {
    const rd: any = notification.related_data ?? {};

    // potential image fields in various related_data shapes
    const image =
      rd.profile ||
      rd.profile_picture ||
      rd.contact?.profile ||
      rd.loggable?.profile ||
      rd.loggable?.agent?.profile_picture ||
      rd.loggable?.loggable?.profile_picture ||
      rd.agent?.profile_picture ||
      rd.owner?.profile_picture ||
      null;

    // derive name to show initial fallback
    const first =
      rd.first_name ??
      rd.firstName ??
      rd.contact?.first_name ??
      rd.contact?.firstName ??
      rd.loggable?.first_name ??
      rd.loggable?.firstName ??
      rd.agent?.first_name ??
      rd.agent?.firstName ??
      '';

    let initials = (first) ? `${(first || '').charAt(0)}`: '';

    // fallback: try extract from title "to Name"
    if (!initials) {
      const titleMatch = /to\s+([A-Za-z\s]+)/i.exec(notification.title || '');
      if (titleMatch && titleMatch[1]) {
        const parts = titleMatch[1].trim().split(/\s+/);
        initials = (parts[0]?.charAt(0) ?? '') + (parts[1]?.charAt(0) ?? '');
      }
    }

    if (!initials) initials = '?';

    // Only show image if we have a valid URL AND it hasn't errored
    const showImage = image && !avatarError;

    return (
      <Avatar className="h-full w-full overflow-hidden rounded-full">
        {showImage ? (
          <AvatarImage 
            src={image} 
            alt={initials}
            className="h-full w-full object-cover object-center rounded-full" 
            onError={() => setAvatarError(true)}
          />
        ) : null}
        {!showImage && (
          <AvatarFallback className="font-medium text-sm">{initials.toUpperCase()}</AvatarFallback>
        )}
      </Avatar>
    );
  };

  const getChannelBadge = () => {
    const rd: any = notification.related_data ?? {};
    const type = (rd.type ?? rd.email_type ?? '').toString().toUpperCase();

    // common badge styles
    //const base = 'h-5 w-5 rounded-full flex items-center justify-center shadow-sm';

    if (type === 'WHATSAPP') {
      return (
        <svg width="25" height="25" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="10" cy="10" r="10" fill="white"/>
        <g clip-path="url(#clip0_367_18101)">
        <path fill-rule="evenodd" clip-rule="evenodd" d="M11.1938 10.5846C11.0045 10.6619 10.8836 10.9582 10.761 11.1096C10.6981 11.1871 10.6231 11.1992 10.5264 11.1604C9.81607 10.8773 9.27154 10.4033 8.87954 9.74961C8.81314 9.64824 8.82505 9.56816 8.90513 9.47402C9.02349 9.33457 9.17232 9.17617 9.20435 8.98828C9.27544 8.57266 8.73208 7.2834 8.01451 7.86758C5.94966 9.5502 11.459 14.0129 12.4534 11.5992C12.7346 10.915 11.5075 10.4561 11.1938 10.5846ZM10.0001 14.1266C9.26978 14.1266 8.55122 13.9324 7.92212 13.5648C7.82115 13.5057 7.69908 13.49 7.58618 13.5207L6.21919 13.8959L6.69536 12.8469C6.76021 12.7041 6.74361 12.5379 6.65201 12.4109C6.14263 11.7049 5.87329 10.8713 5.87329 10C5.87329 7.72441 7.72447 5.87324 10.0001 5.87324C12.2756 5.87324 14.1266 7.72441 14.1266 10C14.1266 12.2754 12.2754 14.1266 10.0001 14.1266ZM10.0001 5C7.24302 5 5.00005 7.24297 5.00005 10C5.00005 10.9699 5.27544 11.9014 5.79869 12.7098L5.03911 14.3826C4.969 14.5371 4.99458 14.718 5.10435 14.8467C5.18872 14.9453 5.31079 15 5.43677 15C5.71841 15 7.25415 14.5174 7.64497 14.4102C8.36743 14.7967 9.17779 15 10.0001 15C12.7569 15 15.0001 12.7568 15.0001 10C15.0001 7.24297 12.7569 5 10.0001 5Z" fill="#39AE41"/>
        </g>
        <defs>
        <clipPath id="clip0_367_18101">
        <rect width="10" height="10" fill="white" transform="translate(5 5)"/>
        </clipPath>
        </defs>
        </svg>
      );
    }

    if (type === 'SMS' || type === 'TEXT') {
      return (
        <svg width="25" height="25" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <circle cx="10" cy="10" r="10" fill="white" />
          <path d="M6 6h8v5H8l-2 2V6z" fill="none" stroke="#2563EB" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    }

    // fallback to email (EmailLog or other)
    return (
      <svg width="25" height="25" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="10" cy="10" r="10" fill="white"/>
      <path d="M5.82146 7L9.63411 9.73729C9.85426 9.89534 10.1458 9.89534 10.366 9.73729L14.1786 7M6.14289 14H13.8572C14.5673 14 15.1429 13.403 15.1429 12.6667V7.33333C15.1429 6.59695 14.5673 6 13.8572 6H6.14289C5.43281 6 4.85718 6.59695 4.85718 7.33333V12.6667C4.85718 13.403 5.43281 14 6.14289 14Z" stroke="#505050" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>

    );
  };

  const getTimeAgo = () => {
    // try {
    //   return formatDistanceToNow(new Date(notification.created_at), { addSuffix: true });
    // } catch {
    //   return notification.created_at;
    // }
    return notification.created_at;
  };

  const stripHtml = (html: string) => {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };
  const getNameFromRelated = (rd: any) => {
    if (!rd) return null;

    // Direct contact-style fields
    const first =
      rd.first_name ??
      rd.firstName ??
      rd.contact?.first_name ??
      rd.contact?.firstName ??
      rd.loggable?.first_name ??
      rd.loggable?.firstName ??
      rd.loggable?.loggable?.first_name ??
      rd.loggable?.loggable?.firstName;
    const last =
      rd.last_name ??
      rd.lastName ??
      rd.contact?.last_name ??
      rd.contact?.lastName ??
      rd.loggable?.last_name ??
      rd.loggable?.lastName ??
      rd.loggable?.loggable?.last_name ??
      rd.loggable?.loggable?.lastName;

    if (first || last) {
      return `${first ?? ''} ${last ?? ''}`.trim();
    }

    // some resources expose nested 'loggable' or 'contact' as plain object
    if (rd.loggable?.first_name || rd.loggable?.last_name) {
      return `${rd.loggable.first_name ?? ''} ${rd.loggable.last_name ?? ''}`.trim();
    }
    if (rd.contact?.first_name || rd.contact?.last_name) {
      return `${rd.contact.first_name ?? ''} ${rd.contact.last_name ?? ''}`.trim();
    }

    // fallback to other common fields
    if (rd.name) return rd.name;
    if (rd.contact_name) return rd.contact_name;
    if (rd.loggable?.name) return rd.loggable.name;

    return null;
  };

  const getDisplayName = () => {
    const rd: any = notification.related_data ?? {};
    const name = getNameFromRelated(rd);
    if (name) return name;

    // try parsing from title e.g. "Email sent to Nirmal Goswami"
    const titleMatch = /to\s+(.+)$/i.exec(notification.title || '');
    if (titleMatch && titleMatch[1]) {
      return titleMatch[1].trim();
    }

    return notification.title;
  };

  
  return (
    <div
      className={cn(
        'flex items-start gap-4 px-5 py-3 cursor-pointer hover:bg-muted/50 transition-colors border-b last:border-b-0',
        !notification.is_read && 'bg-muted/30'
      )}
      onClick={onClick}
    >
      <div className="relative flex-shrink-0 h-10 w-10">
        {getAvatar()}
        <div className="absolute -bottom-1 -right-1">
          {getChannelBadge()}
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium text-sm line-clamp-1">{getDisplayName()}</p>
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