import { parsePhoneNumber } from 'libphonenumber-js';
import { enUS, fr, de, nl, Locale, ar, es, pt, hi } from "date-fns/locale";

export function formatFloatValue(value?: number | null): string {
  if (value === undefined || value === null) return ''

  const truncated = Math.floor(value * 100) / 100
  let str = truncated.toString()

  if (str.includes('.') && str.endsWith('0')) {
    str = str.replace(/\.?0+$/, '')
  }

  return str
}

export const formatPhoneNumber = (phone: string) => {
  try {
    // Ensure phone starts with + for proper parsing
    const phoneWithPlus = phone.startsWith('+') ? phone : `+${phone}`;

    const phoneNumber = parsePhoneNumber(phoneWithPlus);

    // Format with single space after country code
    return `+${phoneNumber.countryCallingCode} ${phoneNumber.nationalNumber}`;

  } catch (error) {
    // Fallback: return original phone number
    return phone;
  }
};

export const localeMap: Record<string, Locale> = {
  en: enUS,
  fr,
  de,
  nl,
  ar,
  es,
  pt,
  hi,
};
