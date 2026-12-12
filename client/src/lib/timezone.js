export const APP_TIMEZONE =
  import.meta.env.VITE_APP_TIMEZONE || 'Asia/Kolkata';

export const getZonedDateTimeInputValue = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
};

export const getZonedDateInputValue = (date = new Date()) =>
  getZonedDateTimeInputValue(date).split('T')[0];
