import { expect, test } from '@playwright/test';
import { formatScreeningDate, formatScreeningTime } from '../../src/lib/events/format-screening-date';

test('formats event dates in the configured IANA timezone', () => {
  const formatted = formatScreeningDate('2026-12-20T18:00:00.000Z', 'Africa/Lagos', 'en-US');

  expect(formatted).toContain('December 20, 2026');
  expect(formatted).toContain('7:00 PM');
});

test('falls back to the viewer timezone when the configured timezone is invalid', () => {
  const value = '2026-12-20T18:00:00.000Z';

  expect(formatScreeningDate(value, 'Invalid/Timezone', 'en-US'))
    .toBe(formatScreeningDate(value, undefined, 'en-US'));
});

test('does not fabricate a date for malformed timestamps', () => {
  expect(formatScreeningDate('not-a-date', 'Africa/Lagos', 'en-US')).toBeNull();
});

test('formats event times in the configured IANA timezone', () => {
  const formatted = formatScreeningTime('2026-12-20T18:00:00.000Z', 'Africa/Lagos', 'en-US');

  expect(formatted).toContain('7:00 PM');
  expect(formatted).toContain('GMT+1');
});

test('falls back to the viewer timezone when the configured time zone is invalid', () => {
  const value = '2026-12-20T18:00:00.000Z';

  expect(formatScreeningTime(value, 'Invalid/Timezone', 'en-US'))
    .toBe(formatScreeningTime(value, undefined, 'en-US'));
});

test('does not fabricate a time for malformed timestamps', () => {
  expect(formatScreeningTime('not-a-date', 'Africa/Lagos', 'en-US')).toBeNull();
});
