const moment = require('moment-timezone');
import {DateRange} from '@pma/shared/interfaces/date-range';
import {dayTime, toShortISO} from '@pma/shared/utils/date/date';

export function splitDateRange(
  dateRange: DateRange,
  dateSensitive?: any,
  dateSensitiveSecondary?: string
): DateRange[] {
  const daysGap = !dateSensitive
    ? 60
    : isNaN(dateSensitive)
    ? dateSensitive[dateSensitiveSecondary || ''] || 60
    : dateSensitive;

  const startDate = moment(dateRange.start).add(-1, 'day').toDate();

  const dates: Date[] = [];
  for (
    let date = dateRange.end;
    moment(date).diff(moment(startDate), 'days') > 0;
    date = moment(date).add(-daysGap, 'day').toDate()
  ) {
    dates.push(date);
  }
  dates.push(startDate);

  const endOffset = dateRange.exclusive ? 1 : 0;
  const dateRanges: DateRange[] = [];
  for (let i = 0; i < dates.length - 1; i++) {
    dateRanges.push({
      start: moment(dates[i + 1])
        .add(1, 'day')
        .toDate(),
      end: moment(dates[i]).add(endOffset, 'day').toDate(),
      exclusive: dateRange.exclusive,
    });
  }
  dateRanges[0].end = moment(dateRanges[0].end).add(-endOffset, 'day').toDate(); // for exclusive date range in **recursive** split call

  return dateRanges;
}

export function equallySplitDateRange(dateRange_: DateRange<string | Date>) {
  const newDateRange = {
    start: new Date(dateRange_.start),
    end: new Date(dateRange_.end),
    exclusive: dateRange_.exclusive || false,
  };

  const gap = moment(newDateRange.end).diff(moment(newDateRange.start), 'days') + 1;

  return splitDateRange(newDateRange, Math.round(gap / 2));
}

export function canSplitDateRange(dateRange: DateRange<string | Date>) {
  const additionalBuffer = dateRange.exclusive ? dayTime * 1.5 : 0; // for daylight savings time

  return new Date(dateRange.start).getTime() + additionalBuffer < new Date(dateRange.end).getTime();
}

export function equallySplitTime(dateRange_: DateRange<string | Date>) {
  const newDateRange = {
    start: new Date(dateRange_.start),
    end: new Date(dateRange_.end),
    exclusive: dateRange_.exclusive,
  };

  const startTime = newDateRange.start.getTime();
  let endTime = newDateRange.end.getTime();
  if (startTime === endTime) {
    newDateRange.end.setUTCHours(23, 59, 59, 999);
    endTime = newDateRange.end.getTime();
  }
  const diff = endTime - startTime;

  const mid = new Date(startTime + Math.round(diff / 2));

  return [
    {
      start: newDateRange.start,
      end: mid,
      exclusive: newDateRange.exclusive,
    },
    {
      start: mid,
      end: newDateRange.end,
      exclusive: newDateRange.exclusive,
    },
  ];
}

export function canSplitTime(dateRange: DateRange<string | Date>) {
  const additionalBuffer = 1; // 1 milli sec between the 'datetime's

  return new Date(dateRange.end).getTime() - new Date(dateRange.start).getTime() >= additionalBuffer;
}

export function validateDateRange(dateRange: DateRange<string | Date>) {
  if (new Date(dateRange.start) > new Date(dateRange.end)) {
    throw new Error(`Invalid date range (${toShortISO(dateRange.start)}, ${toShortISO(dateRange.end)})`);
  }
}
