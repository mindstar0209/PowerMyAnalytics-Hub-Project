import * as moment from 'moment-timezone';
import {DateRange} from '../../../../shared/interfaces/date-range';

export function splitDateRange(start: Date, end: Date, dateSensitive?: any, type?: string, isDateRangeExclusive = false): DateRange[] {
  const daysGap = !dateSensitive ? 60 : (isNaN(dateSensitive) ? dateSensitive[type || ''] || 60 : dateSensitive);

  const startDate = moment(start).add(-1, 'day').toDate();

  const dates = [];
  for (let date = end; moment(date).diff(moment(startDate), 'days') > 0; date = moment(date).add(-daysGap, 'day').toDate()) {
    dates.push(date);
  }
  dates.push(startDate);

  const endOffset = isDateRangeExclusive ? 1 : 0;
  const dateRanges = [];
  for (let i = 0; i < dates.length - 1; i++) {
    dateRanges.push({
      start: moment(dates[i + 1]).add(1, 'day').toDate(),
      end: moment(dates[i]).add(endOffset, 'day').toDate()
    })
  }
  dateRanges[0].end = moment(dateRanges[0].end).add(-endOffset, 'day').toDate(); // for exclusive date range in **recursive** split call

  return dateRanges;
}

export function equallySplitDateRange(start_: string | Date, end_: string | Date, isDateRangeExclusive = false) {
  const start = new Date(start_);
  const end = new Date(end_);

  const gap = moment(end).diff(moment(start), 'days') + 1;

  return splitDateRange(start, end, Math.round(gap / 2), undefined, isDateRangeExclusive);
}

export function canSplitDateRange(start: string | Date, end: string | Date, isDateRangeExclusive = false) {
  const dayTime = 1000 * 60 * 60 * 24;
  const additionalBuffer = isDateRangeExclusive ? dayTime * 1.5 : 0; // for daylight savings time

  return (new Date(start).getTime() + additionalBuffer) < new Date(end).getTime();
}

