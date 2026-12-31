import { expect, test } from '@playwright/test';
import { events } from '../src/data/site';

// A mistyped isoDate silently hides the event, so check the data itself.
for (const event of events) {
  test(`"${event.title}" has a valid isoDate`, () => {
    if (event.isoDate === null) return;
    expect(event.isoDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const date = new Date(`${event.isoDate}T00:00:00Z`);
    expect(date.toString()).not.toBe('Invalid Date');
    expect(date.toISOString().slice(0, 10)).toBe(event.isoDate);
  });
}
