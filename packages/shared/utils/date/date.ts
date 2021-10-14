import {DateRange} from '../../interfaces/date-range';

export const hourMinutes = 60;
export const dayMinutes = 24 * hourMinutes;
export const hourTime = 1000 * 60 * hourMinutes;
export const dayTime = 1000 * 60 * dayMinutes;
export const weekTime = 7 * dayTime;
export const monthTime = 30 * dayTime;
export const yearTime = 365 * dayTime;

export const timeZoneOffset = new Date().getTimezoneOffset();

// Returns a date in ISO 8601 format YYYY-mm-dd
type ShortISOFormat = 'day' | 'month';

export function toShortISO(date: Date | string | any, format: ShortISOFormat = 'day'): string {
  let dateString = date;

  if (typeof date !== 'string') {
    if (date instanceof Date) {
      dateString = date.toISOString();
    } else if (date._isAMomentObject) {
      dateString = date.format();
    } else {
      throw new Error('toShortISO date is not a Date object');
    }
  }

  const limit = format === 'day' ? 10 : 7;
  return (dateString as string).substr(0, limit);
}

export function toYearMonth(date: Date) {
  return toShortISO(date, 'month').replace('-', '');
}

export function mysqlDate(date: Date) {
  return date.toISOString().substr(0, 19).replace('T', ' ');
}

export function dateRangeToStringRange(dates: DateRange<any>): DateRange<string> {
  return {
    exclusive: dates.exclusive,
    start: typeof dates.start === 'string' ? dates.start : toShortISO(dates.start),
    end: typeof dates.end === 'string' ? dates.end : toShortISO(dates.end),
  };
}

export function hourLabel(hour: number) {
  const h = (hour % 12) || 12;
  const a = (hour / 12) % 2 >= 1 ? 'pm' : 'am';

  return h + ':00 ' + a;
}

export function offsetLabel(offset: number) {
  let absolute = (offset - timeZoneOffset) % dayTime;
  if (absolute < 0) {
    absolute += dayTime;
  }
  const hour = Math.floor(absolute / hourMinutes);

  return hourLabel(hour);
}


export function dayOffset(hours: number) {
  return hours * 60;
}
