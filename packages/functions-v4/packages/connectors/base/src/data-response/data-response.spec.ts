import {DataResponse, DateSplitComplexResponse, isDateTimeString} from './data-response';
import {mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';
import {Task} from '@pma-functions/core/src/scheduler/scheduler';

describe('Data Response Dates by timezone', () => {
  it('with no timezone should not being changed', () => {
    const data = [{first: new Date('2020-01-15T19:00:00.000Z')}];

    const fixed = new DataResponse(data);

    expect((fixed.data as any)[0].first).toEqual(new Date('2020-01-15T19:00:00.000Z'));
  });

  it('date with no time should not being changed', () => {
    const data = [{first: new Date('2020-01-15')}];

    const fixed = new DataResponse(data, [], 'America/New_York');

    expect((fixed.data as any)[0].first).toEqual(new Date('2020-01-15'));
  });

  it('with timezone should be changed', () => {
    const data = [{first: new Date('2020-01-15T19:00:00.000Z')}];

    const fixed = new DataResponse(data, [], 'America/New_York');

    expect((fixed.data as any)[0].first).toEqual('2020-01-15T14:00:00');
  });

  it('with timezone should be changed - deep', () => {
    const data = [
      {
        first: {
          second: new Date('2020-01-15T19:00:00.000Z'),
        },
      },
    ];

    const fixed = new DataResponse(data, [], 'America/New_York');

    expect((fixed.data as any)[0].first.second).toEqual('2020-01-15T14:00:00');
  });

  it('generator applying timezone should not return undefined (regression)', () => {
    const data = mapGenerator([{first: new Date('2020-01-15T19:00:00.000Z')}], (row: any) => row);

    const fixedGenerator = new DataResponse(data, []).tz('America/New_York');
    const fixed: any[] = Array.from(fixedGenerator.data);

    expect(fixed[0].first).toEqual('2020-01-15T14:00:00');
  });
});

describe('isDateTimeString function', () => {
  it('should approve datetime string', () => {
    const value = '2020-01-15T19:00:00.000Z';

    expect(isDateTimeString(value)).toBeTruthy();
  });

  it('should approve datetime string with timezone', () => {
    const value = '2021-07-26T20:09:41+00:00';

    expect(isDateTimeString(value)).toBeTruthy();
  });

  it('should not approve date string', () => {
    const value = '2021-07-26';

    expect(isDateTimeString(value)).toBeFalsy();
  });
});

describe('isDateTimeString function', () => {
  it('should approve datetime string', () => {
    const value = '2020-01-15T19:00:00.000Z';

    expect(isDateTimeString(value)).toBeTruthy();
  });

  it('should approve datetime string with timezone', () => {
    const value = '2021-07-26T20:09:41+00:00';

    expect(isDateTimeString(value)).toBeTruthy();
  });

  it('should not approve date string', () => {
    const value = '2021-07-26';

    expect(isDateTimeString(value)).toBeFalsy();
  });

  it('should not use the short iso', () => {
    const start = new Date('2024-03-19T00:00:00.000Z');
    const end = new Date('2024-03-22T11:59:59.000Z');
    const task: Task = {refId: '123', dates: {start, end, exclusive: true}} as any;

    const fixed = new DateSplitComplexResponse(start, end);
    const newTask = fixed.mutate(task);

    expect(isDateTimeString(newTask.dates?.start)).toBeTruthy();
    expect(isDateTimeString(newTask.dates?.end)).toBeTruthy();
  });

  it('should use the short iso', () => {
    const start = new Date('2024-03-19');
    const end = new Date('2024-03-22');
    const task: Task = {refId: '123', dates: {start, end, exclusive: true}} as any;

    const fixed = new DateSplitComplexResponse(start, end);
    const newTask = fixed.mutate(task);

    expect(isDateTimeString(newTask.dates?.start)).toBeFalsy();
    expect(isDateTimeString(newTask.dates?.end)).toBeFalsy();
  });
});
