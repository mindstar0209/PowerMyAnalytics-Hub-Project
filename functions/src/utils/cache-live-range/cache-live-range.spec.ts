import * as expect from 'expect';
import {cacheLiveRange} from './cache-live-range';

describe('Cache Live Ranges', () => {

  const D0 = new Date('2017-01-01');
  const D1 = new Date('2018-01-01');
  const D2 = new Date('2019-01-01');
  const D3 = new Date('2020-01-01');

  const pluses = [D0, D1, D2, D3].map(d => new Date(d));
  pluses.forEach(d => d.setDate(d.getDate() + 1));

  const minuses = [D0, D1, D2, D3].map(d => new Date(d));
  minuses.forEach(d => d.setDate(d.getDate() - 1));

  it('Cache undefined should return only live', () => {
    const noDate = new Date(0);
    const ranges = cacheLiveRange({start: noDate, end: noDate}, {start: D1, end: D2});
    expect(ranges[0].length).toBe(0);
    expect(ranges[1].length).toBe(1);

    const requestRange = ranges[1][0];
    expect(requestRange.start).toBe(D1);
    expect(requestRange.end).toBe(D2);
  });


  it('Contained range should return only cache', () => {
    const ranges = cacheLiveRange({start: D0, end: D3}, {start: D1, end: D2});
    expect(ranges[0].length).toBe(1);
    expect(ranges[1].length).toBe(0);
    const cachedRange = ranges[0][0];
    expect(cachedRange.start).toBe(D1);
    expect(cachedRange.end).toBe(D2);
  });

  it('Right overlap range should return cache and left live', () => {
    const ranges = cacheLiveRange({start: D1, end: D3}, {start: D0, end: D2});

    expect(ranges[0].length).toBe(1);
    expect(ranges[1].length).toBe(1);

    const requestRange = ranges[1][0];
    expect(requestRange.start).toBe(D0);
    expect(requestRange.end.toISOString()).toBe(minuses[1].toISOString());

    const cachedRange = ranges[0][0];
    expect(cachedRange.start).toBe(D1);
    expect(cachedRange.end).toBe(D2);
  });

  it('Left overlap range should return cache and right live', () => {
    const ranges = cacheLiveRange({start: D0, end: D2}, {start: D1, end: D3});

    expect(ranges[0].length).toBe(1);
    expect(ranges[1].length).toBe(1);

    const cachedRange = ranges[0][0];
    expect(cachedRange.start).toBe(D1);
    expect(cachedRange.end).toBe(D2);

    const requestRange = ranges[1][0];
    expect(requestRange.start.toISOString()).toBe(pluses[2].toISOString());
    expect(requestRange.end).toBe(D3);
  });


  it('Middle overlap range should return cache and sides live', () => {
    const ranges = cacheLiveRange({start: D1, end: D2}, {start: D0, end: D3});

    expect(ranges[0].length).toBe(1);
    expect(ranges[1].length).toBe(2);

    const cachedRange = ranges[0][0];
    expect(cachedRange.start).toBe(D1);
    expect(cachedRange.end).toBe(D2);


    const requestRange1 = ranges[1][0];

    expect(requestRange1.start).toBe(D0);
    expect(requestRange1.end.toISOString()).toBe(minuses[1].toISOString());

    const requestRange2 = ranges[1][1];
    expect(requestRange2.start.toISOString()).toBe(pluses[2].toISOString());
    expect(requestRange2.end).toBe(D3);
  });


  it('No overlap to the left should only return live', () => {
    const ranges = cacheLiveRange({start: D2, end: D3}, {start: D0, end: D1});
    console.log(ranges);

    expect(ranges[0].length).toBe(0);
    expect(ranges[1].length).toBe(1);

    const requestRange = ranges[1][0];
    expect(requestRange.start).toBe(D0);
    expect(requestRange.end).toBe(D1);
  });

  it('No overlap to the right should only return live', () => {
    const ranges = cacheLiveRange({start: D0, end: D1}, {start: D2, end: D3});

    expect(ranges[0].length).toBe(0);
    expect(ranges[1].length).toBe(1);

    const requestRange = ranges[1][0];
    expect(requestRange.start).toBe(D2);
    expect(requestRange.end).toBe(D3);
  });

});
