import * as expect from 'expect';
import {fixKeysName} from './fix-keys-name';

describe('Data Object keys', () => {
  it(`blank should be replaced by underscore`, () => {
    const data = {'word word': 5};

    const fixed = fixKeysName(data);

    expect(Object.keys(fixed)[0]).toEqual('word_word');
  });

  it(`blanks should be replaced by underscores`, () => {
    const data = {'word word word': 5};

    const fixed = fixKeysName(data);

    expect(Object.keys(fixed)[0]).toEqual('word_word_word');
  });

  it(`recursive blank should be replaced by underscore`, () => {
    const data = {
      'word  word': {
        'bla bla': 5,
      },
    };

    const fixed = fixKeysName(data);

    const firstKey = Object.keys(fixed)[0];
    expect(firstKey).toEqual('word_word');
    expect(Object.keys(fixed[firstKey])[0]).toEqual('bla_bla');
  });

  it(`two blanks in a row should be replaced by underscore`, () => {
    const data = {'word  word': 5};

    const fixed = fixKeysName(data);

    expect(Object.keys(fixed)[0]).toEqual('word_word');
  });

  it(`dot and blank should be replaced by dot`, () => {
    const data = {'word. word': 5};

    const fixed = fixKeysName(data);

    expect(Object.keys(fixed)[0]).toEqual('word.word');
  });
});
