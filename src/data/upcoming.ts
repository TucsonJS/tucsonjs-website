import type { MeetupEvent } from './site';

// The calendar day in Tucson as YYYY-MM-DD (the format Swedish dates use).
// The site is built on servers set to UTC, where the next day starts at 5 pm
// Tucson time.
const tucsonDay = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Phoenix',
});

// Events that haven't passed yet, as of build time. An event without an
// isoDate is always kept.
export function getUpcomingEvents(
  events: MeetupEvent[],
  now: Date = new Date()
): MeetupEvent[] {
  const today = tucsonDay.format(now);
  return events.filter((event) => !event.isoDate || event.isoDate >= today);
}
