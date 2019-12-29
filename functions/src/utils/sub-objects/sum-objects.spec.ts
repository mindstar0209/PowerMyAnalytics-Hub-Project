import * as expect from 'expect';
import {sumObjects, sumObjectsMetrics} from './sum-objects';

describe('Sum objects', () => {
  it(`Sum object with empty first object`, () => {
    const firstObject = {};
    const secondObject = {'a': 5, 'b': 0};

    const sum = sumObjects([firstObject, secondObject]);

    expect(sum['a']).toBe(5);
    expect(sum['b']).toBe(0);
  });

  it(`Sum object with empty second object`, () => {
    const firstObject = {'a': 5, 'b': 0};
    const secondObject = {};

    const sum = sumObjects([firstObject, secondObject]);

    expect(sum['a']).toBe(5);
    expect(sum['b']).toBe(0);
  });

  it(`Sum two objects`, () => {
    const firstObject = {'a': 5, 'b': 0};
    const secondObject = {'a': 1, 'b': 3};

    const sum = sumObjects([firstObject, secondObject]);

    expect(sum['a']).toBe(6);
    expect(sum['b']).toBe(3);
  });
});

describe('Sum objects by Metrics', () => {
  const objs = [
    {d1: 'some text', d2: 'nothing', m1: '1'},
    {d1: 'some text', d2: 'nothing', m2: 2},
    {d1: 'some text', d2: 'nothing', m1: 3, m2: '4'},
    {d1: 'some text', m1: 5, m2: 6},
    {d2: 'some text', m2: 7},
    {d2: 'some text', m2: 8},
  ];

  it(`Sum object by metrics should equal sum`, () => {
    const sums = sumObjectsMetrics(objs, ['m1', 'm2']);
    expect(sums.length).toBe(3);

    expect(sums[0]).toEqual({d1: 'some text', d2: 'nothing', m1: 4, m2: 6});
    expect(sums[1]).toEqual({d1: 'some text', m1: 5, m2: 6});
    expect(sums[2]).toEqual({d2: 'some text', m1: 0, m2: 15});
  });
});
