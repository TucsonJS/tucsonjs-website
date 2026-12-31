import type { MeetupEvent } from './site';

// Events that haven't passed yet, as of build time. An event without an
// isoDate is always kept.
export function getUpcomingEvents(
  events: MeetupEvent[],
  now: Date = new Date()
): MeetupEvent[] {
  const todayIsoDate = now.toISOString().slice(0, 10);
  return events.filter(
    (event) => !event.isoDate || event.isoDate >= todayIsoDate
  );
}
