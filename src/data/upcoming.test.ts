import { describe, expect, test } from 'vitest';
import type { MeetupEvent } from './site';
import { getUpcomingEvents } from './upcoming';

function meetup(title: string, isoDate: string | null): MeetupEvent {
  return {
    title,
    date: null,
    time: null,
    isoDate,
    location: 'TBD',
    lumaUrl: null,
  };
}

function titlesAt(now: string, events: MeetupEvent[]) {
  return getUpcomingEvents(events, new Date(now)).map((event) => event.title);
}

describe('getUpcomingEvents', () => {
  const january = meetup('January', '2027-01-21');

  // Tucson is UTC-7 all year.
  test.each([
    ['the day before', '2027-01-20T12:00:00-07:00', true],
    ['the start of the day', '2027-01-21T00:00:00-07:00', true],
    ['before 5 pm on the day', '2027-01-21T16:59:00-07:00', true],
    ['during the meetup', '2027-01-21T17:30:00-07:00', true],
    ['the last minute of the day', '2027-01-21T23:59:00-07:00', true],
    ['the start of the next day', '2027-01-22T00:00:00-07:00', false],
    ['the next month', '2027-02-10T12:00:00-07:00', false],
  ])('at %s', (_when, now, shown) => {
    expect(titlesAt(now, [january])).toEqual(shown ? ['January'] : []);
  });

  test('uses the same time zone in summer', () => {
    const july = meetup('July', '2027-07-15');
    expect(titlesAt('2027-07-15T23:59:00-07:00', [july])).toEqual(['July']);
    expect(titlesAt('2027-07-16T00:00:00-07:00', [july])).toEqual([]);
  });

  test('handles the change of year', () => {
    const december = meetup('December', '2026-12-31');
    expect(titlesAt('2026-12-31T20:00:00-07:00', [december, january])).toEqual([
      'December',
      'January',
    ]);
    expect(titlesAt('2027-01-01T00:00:00-07:00', [december, january])).toEqual([
      'January',
    ]);
  });

  test('keeps events that have no isoDate yet', () => {
    const undated = meetup('Undated', null);
    expect(titlesAt('2030-01-01T12:00:00-07:00', [undated, january])).toEqual([
      'Undated',
    ]);
  });

  test('returns nothing when there are no events', () => {
    expect(titlesAt('2027-01-01T12:00:00-07:00', [])).toEqual([]);
  });
});
