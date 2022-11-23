import {DataResponse, isDateTimeString} from './data-response';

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
