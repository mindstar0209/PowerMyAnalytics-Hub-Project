import * as expect from 'expect';
import {flattenArrays} from './facebook_pages.connector';

describe('flattenArrays', () => {
  it(`Should not flatt undefined`, () => {
    const data = undefined;

    flattenArrays(data);
    expect(data).toEqual(undefined);
  });

  it(`Should not flatt null`, () => {
    const data = null;

    flattenArrays(data);
    expect(data).toEqual(null);
  });

  it(`Should correctly flatt empty object`, () => {
    const data = {};

    flattenArrays(data);
    expect(data).toEqual({});
  });

  it(`Should correctly flatt object contain empty array`, () => {
    const data = {
      a: [],
    };

    flattenArrays(data);
    expect(data).toEqual({a: null});
  });

  it(`Should correctly flatt object that not contain array`, () => {
    const data = {
      a: 18,
      b: 'abc',
    };

    flattenArrays(data);
    expect(data).toEqual({a: 18, b: 'abc'});
  });

  it(`Should correctly flatt object contain array of strings`, () => {
    const data = {
      a: ['a', 'b', 'c'],
    };

    flattenArrays(data);
    expect(data).toEqual({a: 'a,b,c'});
  });

  it(`Should correctly flatt object that contain array of objects`, () => {
    const data = {
      a: 18,
      b: 65,
      c: {d: [{key: '3608'}]},
    };

    flattenArrays(data);
    expect(data).toEqual({a: 18, b: 65, c: {d: '3608'}});
  });
});
