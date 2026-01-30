import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateString: string | null): string {
    if (!dateString) return '';

    const userTimezone = localStorage.getItem('user_timezone');
    const companyTimezone = localStorage.getItem('company_timezone');
    const currentTimezoneName = localStorage.getItem('current_time_zone_name');
    
    const timeZone = (userTimezone && userTimezone !== '') 
        ? userTimezone 
        : ((companyTimezone && companyTimezone !== '') 
            ? companyTimezone 
            : ((currentTimezoneName && currentTimezoneName !== '') 
                ? currentTimezoneName 
                : Intl.DateTimeFormat().resolvedOptions().timeZone));

    try {
        // Create a date object aware of the timezone
        const zonedDate = new TZDate(new Date(dateString), timeZone);
        return format(zonedDate, 'MMM dd, yyyy h:mm a');
    } catch {
        return format(new Date(dateString), 'MMM dd, yyyy h:mm a');
    }
}
