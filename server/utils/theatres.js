import Theatre from '../models/Theatre.js';
import { parseZonedDateTime, getDateKeyInTimeZone } from './timezoneUtils.js';

export const active = { status: 'approved', isActive: true };
export const clean = (value) =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
export const cityName = (value) =>
  clean(value)
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());
export const publicFilter = (city) => ({
  ...active,
  ...(cityName(city) ? { city: cityName(city) } : {}),
});

export async function visibleShows(city) {
  const ids = await Theatre.distinct('_id', publicFilter(city));
  const options = [{ theatre: { $in: ids } }];
  // Existing records have no reliable city. Keep them in All Cities only.
  if (!cityName(city)) options.push({ theatre: null });
  return { showDateTime: { $gt: new Date() }, $or: options };
}

export function check(condition, message) {
  if (!condition) throw Object.assign(new Error(message), { status: 400 });
}

export function buildSlots(input, runtime, now = Date.now()) {
  check(Number.isSafeInteger(runtime) && runtime > 0, 'Set a valid movie runtime first');
  check(Array.isArray(input) && input.length, 'Choose a show time');
  const slots = input
    .flatMap((row) => {
      const times = Array.isArray(row?.time) ? row.time : [row?.time];
      check(times.length, 'Missing time');
      return times.map((time) => {
        check(
          typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time),
          'Invalid time',
        );
        const start = parseZonedDateTime(row.date + 'T' + time);
        check(
          start && getDateKeyInTimeZone(start) === row.date && +start > now,
          'Choose a valid future date and time',
        );
        return { showDateTime: start, endTime: new Date(+start + runtime * 60000) };
      });
    })
    .sort((a, b) => a.showDateTime - b.showDateTime);
  for (let i = 1; i < slots.length; i++)
    check(
      slots[i].showDateTime >= slots[i - 1].endTime,
      'Selected shows overlap on this screen',
    );
  return slots;
}
export function conflict(slot) {
  return { showDateTime: { $lt: slot.endTime }, endTime: { $gt: slot.showDateTime } };
}
export function mapsLink(value) {
  if (!clean(value)) return '';
  let url;
  try {
    url = new URL(clean(value));
  } catch {
    check(false, 'Invalid Google Maps link');
  }
  check(
    url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      (['maps.app.goo.gl', 'maps.google.com', 'maps.google.co.in'].includes(url.hostname) ||
        (/^(www\.)?google\.(com|co\.in)$/.test(url.hostname) &&
          /^\/maps(\/|$)/.test(url.pathname))),
    'Use a Google Maps HTTPS link',
  );
  return url.href;
}
export function failure(res, error) {
  if (error.code === 11000)
    return res
      .status(409)
      .json({ success: false, message: 'This theatre has already been submitted' });
  if (error.status === 400 || error.name === 'CastError' || error.name === 'ValidationError')
    return res
      .status(400)
      .json({
        success: false,
        message: error.status === 400 ? error.message : 'Invalid details',
      });
  console.error(error);
  res.status(500).json({ success: false, message: 'Could not complete the request' });
}
