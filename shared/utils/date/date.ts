export const dayMinutes = 24 * 60;
export const dayTime = 1000 * 60 * dayMinutes;

export const timeZoneOffset = new Date().getTimezoneOffset();

// Returns a date in ISO 8601 format YYYY-mm-dd
export function toShortISO(date: Date): string {
  return date.toISOString().substr(0, 10);
}
