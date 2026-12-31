import { describe, expect, test } from 'vitest';
import { events } from './site';

// site.ts is edited by hand before each meetup. These catch typos that would
// otherwise hide an event or show the wrong day.
const dated = events.flatMap(({ title, date, isoDate }) =>
  isoDate ? [{ title, date, isoDate }] : []
);

describe('event dates in site.ts', () => {
  test('isoDate is a real day written as YYYY-MM-DD', () => {
    for (const { title, isoDate } of dated) {
      expect(isoDate, title).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const day = new Date(`${isoDate}T00:00:00Z`);
      expect(day.getTime(), title).not.toBeNaN();
      expect(day.toISOString().slice(0, 10), title).toBe(isoDate);
    }
  });

  test('the date shown is the same day as isoDate', () => {
    for (const { title, date, isoDate } of dated) {
      if (!date) continue;
      const expected = new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${isoDate}T00:00:00Z`));
      expect(date, title).toMatch(new RegExp(`^${expected}(?!\\d)`));
    }
  });

  test('events are listed soonest first', () => {
    const days = dated.map(({ isoDate }) => isoDate);
    expect(days).toEqual([...days].sort());
  });
});
