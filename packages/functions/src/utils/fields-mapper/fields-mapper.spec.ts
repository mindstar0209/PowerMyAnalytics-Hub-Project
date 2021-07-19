import * as expect from 'expect';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {FieldsMapper} from './fields-mapper';

describe('Fields Mapper', () => {
  const dictionary: Dictionary<string> = {
    a: 'z',
    b: 'y',
    c: 'x'
  };
  const mapper = new FieldsMapper(dictionary);

  it(`Fields mapper should build reverse dictionary`, () => {
    expect(mapper.reverseDictionary).toStrictEqual({
      z: 'a',
      y: 'b',
      x: 'c'
    });
  });

  it(`Fields mapper should translate array of fields`, () => {
    const translated = mapper.translate(['a', 'b', 'c']);

    expect(translated).toStrictEqual(['z', 'y', 'x']);
  });

  it(`Fields mapper should build data`, () => {
    const data = [{
      z: 1,
      y: 2
    }];

    const fixed = mapper.buildData(data);

    expect(fixed).toStrictEqual([{
      a: 1,
      b: 2
    }]);
  });

  it(`Fields mapper should build data for field that not in the dictionary`, () => {
    const data = [{
      t: 3
    }];

    const fixed = mapper.buildData(data);

    expect(fixed).toStrictEqual([{
      t: 3
    }]);
  });
});
