import * as expect from 'expect';
import {DataResponse} from './data-response';

describe('Data Response Dates by timezone', () => {
  it(`with no timezone should not being changed`, () => {
    const data = [{first: new Date('2020-01-15T19:00:00.000Z')}];

    const fixed = new DataResponse(data);

    expect((fixed.data as any)[0].first).toEqual(new Date('2020-01-15T19:00:00.000Z'));
  });

  it(`date with no time should not being changed`, () => {
    const data = [{first: new Date('2020-01-15')}];

    const fixed = new DataResponse(data, [], 'America/New_York');

    expect((fixed.data as any)[0].first).toEqual(new Date('2020-01-15'));
  });

  it(`with timezone should be changed`, () => {
    const data = [{first: new Date('2020-01-15T19:00:00.000Z')}];

    const fixed = new DataResponse(data, [], 'America/New_York');

    expect((fixed.data as any)[0].first).toEqual('2020-01-15T14:00:00');
  });

  it(`with timezone should be changed - deep`, () => {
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
