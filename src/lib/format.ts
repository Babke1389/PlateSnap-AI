import i18n from '../i18n';
import { addDaysISO, currentLocaleTag, todayISO } from './calories';

export function fmtNum(n: number, maxDecimals = 0): string {
  try {
    return new Intl.NumberFormat(currentLocaleTag(), { maximumFractionDigits: maxDecimals }).format(n);
  } catch {
    return maxDecimals === 0 ? String(Math.round(n)) : String(Number(n.toFixed(maxDecimals)));
  }
}

function toDate(dateISO: string): Date {
  return new Date(dateISO + 'T00:00:00');
}

// "28 nov" style — day number plus short month, in the app language.
export function shortDate(dateISO: string): string {
  return toDate(dateISO).toLocaleDateString(currentLocaleTag(), { day: 'numeric', month: 'short' });
}

export function longDate(dateISO: string): string {
  return toDate(dateISO).toLocaleDateString(currentLocaleTag(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// Header title: "Today", or "Yesterday,\n28 nov" (two lines), or "Sa, 22 nov".
export function dayTitle(dateISO: string): string {
  const today = todayISO();
  if (dateISO === today) return i18n.t('common.today');
  if (dateISO === addDaysISO(today, -1)) return `${i18n.t('common.yesterday')},\n${shortDate(dateISO)}`;
  if (dateISO === addDaysISO(today, 1)) return `${i18n.t('common.tomorrow', 'Tomorrow')},\n${shortDate(dateISO)}`;
  return `${weekdayShort(dateISO)},\n${shortDate(dateISO)}`;
}

export function weekdayShort(dateISO: string): string {
  const raw = toDate(dateISO).toLocaleDateString(currentLocaleTag(), { weekday: 'short' }).replace('.', '');
  return i18n.language === 'en' ? raw.slice(0, 2) : raw;
}

export function monthYear(dateISO: string): string {
  return toDate(dateISO).toLocaleDateString(currentLocaleTag(), { month: 'long', year: 'numeric' });
}

export function monthName(dateISO: string): string {
  return toDate(dateISO).toLocaleDateString(currentLocaleTag(), { month: 'long' });
}

export function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return i18n.t('time.justNow', 'just now');
  if (mins < 60) return i18n.t('time.minutesAgo', { count: mins, defaultValue_one: '{{count}} min ago', defaultValue_other: '{{count}} min ago' });
  const hours = Math.round(mins / 60);
  if (hours < 24) return i18n.t('time.hoursAgo', { count: hours, defaultValue_one: '{{count}} h ago', defaultValue_other: '{{count}} h ago' });
  return shortDate(iso.slice(0, 10));
}

export function kgToDisplay(kg: number, units: 'metric' | 'imperial'): { value: number; unit: string } {
  return units === 'imperial'
    ? { value: Math.round(kg * 2.20462 * 10) / 10, unit: 'lb' }
    : { value: Math.round(kg * 10) / 10, unit: 'kg' };
}
