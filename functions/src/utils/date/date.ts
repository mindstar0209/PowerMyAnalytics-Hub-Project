// Returns a date in ISO 8601 format YYYY-mm-dd
export function toShortISO(date: Date): string {
  return date.toISOString().substr(0, 10);
}
