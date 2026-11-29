import assert from 'node:assert/strict';
import test from 'node:test';
import { soilCheckCalendar } from './soilCheckCalendar.ts';

const now = new Date('2026-11-29T00:00:00Z');
const plant = { id: '2e98a213-c9b2-4939-b75c-2bb455bcc121', name: 'Fern', next_check_at: new Date(2026, 11, 1, 0, 10).toISOString() };

test('exports one private, all-day inspection on the local civil date', () => {
  const event = soilCheckCalendar(plant, now)!.contents;
  assert.match(event, /DTSTART;VALUE=DATE:20261201\r\n/);
  assert.match(event, /DTSTAMP:20261129T000000Z\r\n/);
  assert.match(event, /SUMMARY:Check the soil for Fern\r\n/);
  assert.match(event, /CLASS:PRIVATE\r\n/);
  assert.doesNotMatch(event, /RRULE|ATTENDEE|ORGANIZER|LOCATION|https?:/);
  assert.equal(event.match(/^UID:.*$/m)?.[0],
    soilCheckCalendar({ ...plant, name: 'Renamed' }, new Date(now.getTime() + 1000))!.contents.match(/^UID:.*$/m)?.[0]);
});

test('escapes names and folds Unicode into calendar lines of at most 75 octets', () => {
  const name = '🌱'.repeat(32) + ',;\\\r\nLOCATION:home';
  const event = soilCheckCalendar({ ...plant, name }, now)!.contents;
  const lines = event.split('\r\n');
  assert.ok(lines.some(line => line.startsWith(' ')));
  assert.ok(lines.every(line => Buffer.byteLength(line) <= 75));
  assert.ok(!lines.some(line => line.startsWith('LOCATION:')));
  const unfolded = event.replaceAll('\r\n ', '');
  assert.ok(unfolded.includes('🌱'.repeat(32) + '\\,\\;\\\\\\nLOCATION:home'));
});

test('omits missing, invalid and expired estimates', () => {
  for (const next_check_at of [null, '', 'bad', now.toISOString(), '2026-11-28T00:00:00Z']) {
    assert.equal(soilCheckCalendar({ ...plant, next_check_at }, now), null);
  }
});
