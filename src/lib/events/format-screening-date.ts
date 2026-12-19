export function formatScreeningDate(
  value: string,
  timeZone?: string | null,
  locale?: string,
): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const baseOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  };

  if (timeZone) {
    try {
      return new Intl.DateTimeFormat(locale, { ...baseOptions, timeZone }).format(date);
    } catch {
      // An invalid configured IANA zone must not hide a valid event date.
    }
  }

  return new Intl.DateTimeFormat(locale, baseOptions).format(date);
}

export function formatScreeningTime(
  value: string,
  timeZone?: string | null,
  locale?: string,
): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const baseOptions: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  };

  if (timeZone) {
    try {
      return new Intl.DateTimeFormat(locale, { ...baseOptions, timeZone }).format(date);
    } catch {
      // An invalid configured IANA zone must not hide a valid event time.
    }
  }

  return new Intl.DateTimeFormat(locale, baseOptions).format(date);
}
