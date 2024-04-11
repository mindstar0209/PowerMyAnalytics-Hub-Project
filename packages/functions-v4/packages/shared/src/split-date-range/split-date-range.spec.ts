import expect from 'expect';
import {
  canSplitTime,
  equallySplitDateRange,
  equallySplitTime,
  splitDateRange,
  validateDateRange,
} from './split-date-range';
import {toShortISO} from '@pma/shared/utils/date/date';

describe('Date Array', () => {
  it('dateSensitive = 1 should return date ranges array where start date is the end date', () => {
    const start = new Date('2019-04-04');
    const end = new Date('2019-04-05');

    const arr = splitDateRange({start, end}, 1);

    expect(arr[1].start).toEqual(new Date('2019-04-04'));
    expect(arr[1].end).toEqual(new Date('2019-04-04'));
    expect(arr[0].start).toEqual(new Date('2019-04-05'));
    expect(arr[0].end).toEqual(new Date('2019-04-05'));
  });

  it('dateSensitive = 5 should return date ranges array with 5 days gap', () => {
    const start = new Date('2019-04-04');
    const end = new Date('2019-04-15');

    const arr = splitDateRange({start, end}, 5);

    expect(arr[2].start).toEqual(new Date('2019-04-04'));
    expect(arr[2].end).toEqual(new Date('2019-04-05'));
    expect(arr[1].start).toEqual(new Date('2019-04-06'));
    expect(arr[1].end).toEqual(new Date('2019-04-10'));
    expect(arr[0].start).toEqual(new Date('2019-04-11'));
    expect(arr[0].end).toEqual(new Date('2019-04-15'));
  });

  it('dateSensitive dictionary should return date ranges array with 5 days gap', () => {
    const start = new Date('2019-04-04');
    const end = new Date('2019-04-15');

    const arr = splitDateRange({start, end}, {abc: 5}, 'abc');

    expect(arr[2].start).toEqual(new Date('2019-04-04'));
    expect(arr[2].end).toEqual(new Date('2019-04-05'));
    expect(arr[1].start).toEqual(new Date('2019-04-06'));
    expect(arr[1].end).toEqual(new Date('2019-04-10'));
    expect(arr[0].start).toEqual(new Date('2019-04-11'));
    expect(arr[0].end).toEqual(new Date('2019-04-15'));
  });

  it('dateSensitive dictionary when key not found should return date ranges array with 60 days gap', () => {
    const start = new Date('2019-04-04');
    const end = new Date('2019-06-06');

    const arr = splitDateRange({start, end}, {abc: 5}, 'xyz');

    expect(arr.length).toEqual(2);
    expect(arr[1].start).toEqual(new Date('2019-04-04'));
    expect(arr[1].end).toEqual(new Date('2019-04-07'));
    expect(arr[0].start).toEqual(new Date('2019-04-08'));
    expect(arr[0].end).toEqual(new Date('2019-06-06'));
  });
});

it('Falsy dateSensitive should return date ranges array with 60 days gap', () => {
  const start = new Date('2019-04-04');
  const end = new Date('2019-06-06');

  const arr = splitDateRange({start, end}, false);

  expect(arr.length).toEqual(2);
  expect(arr[1].start).toEqual(new Date('2019-04-04'));
  expect(arr[1].end).toEqual(new Date('2019-04-07'));
  expect(arr[0].start).toEqual(new Date('2019-04-08'));
  expect(arr[0].end).toEqual(new Date('2019-06-06'));
});

it('Exclusive date range should return 3 objects in the array', () => {
  const start = new Date('2019-06-01');
  const end = new Date('2019-06-08');

  const arr = splitDateRange({start, end, exclusive: true}, 3);

  expect(arr.length).toEqual(3);
  expect(arr[2].start).toEqual(new Date('2019-06-01'));
  expect(arr[2].end).toEqual(new Date('2019-06-03'));
  expect(arr[1].start).toEqual(new Date('2019-06-03'));
  expect(arr[1].end).toEqual(new Date('2019-06-06'));
  expect(arr[0].start).toEqual(new Date('2019-06-06'));
  expect(arr[0].end).toEqual(new Date('2019-06-08'));
});

describe('Date Array', () => {
  it('Split Inclusive date range should return 2 objects in the array', () => {
    const start = new Date('2019-06-01');
    const end = new Date('2019-06-06');

    const arr = equallySplitDateRange({start, end, exclusive: false});

    expect(arr.length).toEqual(2);
    expect(arr[1].start).toEqual(new Date('2019-06-01'));
    expect(arr[1].end).toEqual(new Date('2019-06-03'));
    expect(arr[0].start).toEqual(new Date('2019-06-04'));
    expect(arr[0].end).toEqual(new Date('2019-06-06'));
  });

  it('Split Exclusive date range should return 2 objects in the array', () => {
    const start = new Date('2019-06-01');
    const end = new Date('2019-06-04');

    const arr = equallySplitDateRange({start, end, exclusive: true});

    expect(arr.length).toEqual(2);
    expect(arr[1].start).toEqual(new Date('2019-06-01'));
    expect(arr[1].end).toEqual(new Date('2019-06-03'));
    expect(arr[0].start).toEqual(new Date('2019-06-03'));
    expect(arr[0].end).toEqual(new Date('2019-06-04'));
  });

  it('Split Exclusive date range with 3 elements should return 2 objects in the array', () => {
    const start = new Date('2019-06-01');
    const end = new Date('2019-06-03');

    const arr = equallySplitDateRange({start, end, exclusive: true});

    expect(arr.length).toEqual(2);
    expect(arr[1].start).toEqual(new Date('2019-06-01'));
    expect(arr[1].end).toEqual(new Date('2019-06-02'));
    expect(arr[0].start).toEqual(new Date('2019-06-02'));
    expect(arr[0].end).toEqual(new Date('2019-06-03'));
  });

  it('Split Exclusive date range with 3 elements should return 2 objects in the array with daylight saving time', () => {
    const start = new Date(2019, 9, 1);
    const end = new Date(2019, 9, 31);

    const arr = equallySplitDateRange({start, end, exclusive: true});

    expect(arr.length).toEqual(2);
    expect(arr[1].start).toEqual(start);
    expect(arr[1].end).toEqual(new Date(2019, 9, 16));
    expect(arr[0].start).toEqual(new Date(2019, 9, 16));
    expect(arr[0].end).toEqual(end);
  });

  it('Split Exclusive date range with 3 elements should return 2 objects in the array with daylight saving time', () => {
    const start = new Date(2019, 9, 24);
    const end = new Date(2019, 9, 31);

    const arr = equallySplitDateRange({start, end});

    expect(arr.length).toEqual(2);
    expect(arr[1].start).toEqual(start);
    expect(arr[1].end).toEqual(new Date(2019, 9, 27));
    expect(arr[0].start).toEqual(new Date(2019, 9, 28));
    expect(arr[0].end).toEqual(end);
  });
});

describe('Date Validation', () => {
  it(`should throw an error when the start date doesn't precede the end date chronologically`, () => {
    const start = new Date('2024-01-02');
    const end = new Date('2024-01-01');

    expect(() => validateDateRange({start, end})).toThrow(
      `Invalid date range (${toShortISO(start)}, ${toShortISO(end)})`
    );
  });

  it(`shouldn't throw an error when the start date precede the end date chronologically`, () => {
    const start = new Date('2024-01-01');
    const end = new Date('2024-01-01');

    expect(() => validateDateRange({start, end})).not.toThrow(
      `Invalid date range (${toShortISO(start)}, ${toShortISO(end)})`
    );
  });

  it('should equally split the time in one day exclusive', () => {
    const dateRanges = [
      {
        start: new Date('2024-03-19T00:00:00.000Z'),
        end: new Date('2024-03-20T00:00:00.000Z'),
      },
      {
        start: new Date('2024-03-19'),
        end: new Date('2024-03-20'),
      },
    ];
    dateRanges.forEach(dateRange => {
      const result = equallySplitTime(dateRange);

      const first = result[0];
      const second = result[1];

      expect(first.start).toEqual(dateRange.start);
      expect(first.end).toEqual(new Date('2024-03-19T12:00:00.000Z'));
      expect(second.start).toEqual(new Date('2024-03-19T12:00:00.000Z'));
      expect(second.end).toEqual(new Date('2024-03-20T00:00:00.000Z'));
    });
  });

  it('should equally split the time for same day without time', () => {
    const dateRange = {
      start: new Date('2024-03-19'),
      end: new Date('2024-03-19'),
    };

    const result = equallySplitTime(dateRange);
    const first = result[0];
    const second = result[1];

    expect(first.start).toEqual(dateRange.start);
    expect(first.end).toEqual(new Date('2024-03-19T12:00:00.000Z'));
    expect(second.start).toEqual(new Date('2024-03-19T12:00:00.000Z'));
    expect(second.end).toEqual(new Date('2024-03-19T23:59:59.999Z'));
  });

  it('should allow to split time up to 1 milli second', () => {
    const dateRange = {
      start: new Date('2024-03-19T12:00:00.000Z'),
      end: new Date('2024-03-19T12:00:00.002Z'),
    };

    expect(canSplitTime(dateRange)).toBeTruthy();
  });

  it('should reject to split time', () => {
    const dateRange = {
      start: new Date('2024-03-19T12:00:00.000Z'),
      end: new Date('2024-03-19T12:00:00.001Z'),
    };

    expect(canSplitTime(dateRange)).toBeFalsy();
  });

  it('should split 1 second', () => {
    const dateRange = {
      start: new Date('2024-03-19T12:00:01.000Z'),
      end: new Date('2024-03-19T12:00:02.000Z'),
    };

    const result = equallySplitTime(dateRange);
    const first = result[0];
    const second = result[1];

    expect(first.start).toEqual(dateRange.start);
    expect(first.end).toEqual(new Date('2024-03-19T12:00:01.500Z'));
    expect(second.start).toEqual(new Date('2024-03-19T12:00:01.500Z'));
    expect(second.end).toEqual(new Date('2024-03-19T12:00:02.000Z'));
  });
});
