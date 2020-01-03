import {ServerError} from '../../../functions/src/utils/errors/errors';
import {DateRange} from '../../interfaces/date-range';

export const dayMinutes = 24 * 60;
export const hourTime = 1000 * 60 * 60;
export const dayTime = 1000 * 60 * dayMinutes;
export const weekTime = 7 * dayTime;
export const yearTime = 365 * dayTime;

export const timeZoneOffset = new Date().getTimezoneOffset();

// Returns a date in ISO 8601 format YYYY-mm-dd
type ShortISOFormat = 'day' | 'month';

export function toShortISO(date: Date, format: ShortISOFormat = 'day'): string {
  if (!(date instanceof Date)) {
    throw new ServerError('toShortISO date is not a Date object');
  }

  const limit = format === 'day' ? 10 : 7;
  return date.toISOString().substr(0, limit);
}

export function dateRangeToStringRange(dates: DateRange<any>): DateRange<string> {
  return {
    exclusive: dates.exclusive,
    start: typeof dates.start === 'string' ? dates.start : toShortISO(dates.start),
    end: typeof dates.end === 'string' ? dates.end : toShortISO(dates.end),
  };
}
