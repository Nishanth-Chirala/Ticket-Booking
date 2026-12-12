export const dateFormat = (date) => {
  return new Date(date).toLocaleString('en-US', {
    timeZone: import.meta.env.VITE_APP_TIMEZONE || 'Asia/Kolkata',
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  });
};
