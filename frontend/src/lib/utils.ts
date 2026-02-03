import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// function that works same as formatDate but for table column specifically
export function formatDateTable(dateString: string | null | undefined): string {
    return formatDate(dateString);
}

export function formatDateTime(dateString: string | null | undefined): string {
    return formatDate(dateString);
}


export function formatDateOnly(dateString: string | null | undefined): string {
    return formatDate(dateString, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

export function calculateDaysSince(dateString: string | null | undefined): number | null {
    if (!dateString) return null;

    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return null;

        // Get timezone from localStorage (same logic as formatDate)
        const userTimezone = localStorage.getItem('user_timezone');
        const companyTimezone = localStorage.getItem('company_timezone');
        const currentTimezoneName = localStorage.getItem('current_time_zone_name');
        
        let timeZone = (userTimezone && userTimezone !== '') 
            ? userTimezone 
            : ((companyTimezone && companyTimezone !== '') 
                ? companyTimezone 
                : ((currentTimezoneName && currentTimezoneName !== '') 
                    ? currentTimezoneName 
                    : Intl.DateTimeFormat().resolvedOptions().timeZone));

        // Basic validation for timezone string
        if (typeof timeZone !== 'string') {
            timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        }

        const now = new Date();
        
        // Convert both dates to the user's timezone and get start of day
        // We use toLocaleString to get the date in the target timezone, then parse it back
        const dateInTz = new Date(date.toLocaleString('en-US', { timeZone }));
        const nowInTz = new Date(now.toLocaleString('en-US', { timeZone }));
        
        // Get start of day for both dates in the target timezone
        const dateStartOfDay = new Date(dateInTz.getFullYear(), dateInTz.getMonth(), dateInTz.getDate());
        const nowStartOfDay = new Date(nowInTz.getFullYear(), nowInTz.getMonth(), nowInTz.getDate());
        
        // Calculate difference in milliseconds and convert to days
        const diffInMs = nowStartOfDay.getTime() - dateStartOfDay.getTime();
        const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
        
        return diffInDays;
    } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Error calculating days since:', error);
        return null;
    }
}

export function formatDate(dateString: string | null | undefined, customOptions?: Intl.DateTimeFormatOptions): string {
    if (!dateString) return '-';

    const userTimezone = localStorage.getItem('user_timezone');
    const companyTimezone = localStorage.getItem('company_timezone');
    const currentTimezoneName = localStorage.getItem('current_time_zone_name');
    
    let timeZone = (userTimezone && userTimezone !== '') 
        ? userTimezone 
        : ((companyTimezone && companyTimezone !== '') 
            ? companyTimezone 
            : ((currentTimezoneName && currentTimezoneName !== '') 
                ? currentTimezoneName 
                : Intl.DateTimeFormat().resolvedOptions().timeZone));

    // Basic validation for timezone string to avoid obvious crashes
    if (typeof timeZone !== 'string') {
        timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    }

    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return '-';

        const defaultOptions: Intl.DateTimeFormatOptions = {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: 'numeric',
            hour12: true,
        };

        const options = customOptions || defaultOptions;

        try {
            // Try to format with the preferred timezone
            return new Intl.DateTimeFormat('en-US', { ...options, timeZone }).format(date);
        } catch (_tzError) {
            // If timezone is invalid, fallback to local system timezone
            // eslint-disable-next-line no-console
            console.warn(`Invalid timezone '${timeZone}', falling back to local.`);
            return new Intl.DateTimeFormat('en-US', options).format(date);
        }
    } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Error formatting date:', error);
        return dateString || '-'; // Ultimate fallback
    }
}
