import type { GardenPlant } from './gardenApi';

const encoder = new TextEncoder();

function foldLine(line: string) {
  let folded = '';
  let bytes = 0;
  for (const character of line) {
    const width = encoder.encode(character).length;
    if (bytes + width > 75) {
      folded += '\r\n ';
      bytes = 1;
    }
    folded += character;
    bytes += width;
  }
  return folded;
}

function calendarText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
    .replace(/[,;]/g, '\\$&');
}

export function soilCheckCalendar(
  plant: Pick<GardenPlant, 'id' | 'name' | 'next_check_at'>,
  now = new Date(),
) {
  const due = new Date(plant.next_check_at ?? '');
  if (!(due.getTime() > now.getTime())) return null;
  const day = [due.getFullYear(), String(due.getMonth() + 1).padStart(2, '0'), String(due.getDate()).padStart(2, '0')].join('');
  const contents = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Petey Plant//Garden//EN',
    'BEGIN:VEVENT',
    `UID:${calendarText(plant.id)}-${day}@peteyplant.invalid`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART;VALUE=DATE:${day}`,
    `SUMMARY:Check the soil for ${calendarText(plant.name)}`,
    'DESCRIPTION:Estimated check date. Feel the potting mix and check the saucer before deciding what to do.',
    'CLASS:PRIVATE', 'TRANSP:TRANSPARENT', 'END:VEVENT', 'END:VCALENDAR',
  ].map(foldLine).join('\r\n') + '\r\n';
  return { due, contents };
}
