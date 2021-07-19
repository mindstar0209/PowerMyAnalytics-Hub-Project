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
    expect(mapper.reverseDictionary['z']).toBe('a');
    expect(mapper.reverseDictionary['y']).toBe('b');
    expect(mapper.reverseDictionary['x']).toBe('c');
  });

  it(`Fields mapper should translate array of fields`, () => {
    const translated = mapper.translate(['a', 'b', 'c']);

    expect(translated[0]).toBe('z');
    expect(translated[1]).toBe('y');
    expect(translated[2]).toBe('x');
  });

  it(`Fields mapper should build data`, () => {
    const data = [{z: 1, y: 2}];

    const fixed = mapper.buildData(data);

    expect(fixed[0]['a']).toBe(1);
    expect(fixed[0]['b']).toBe(2);
  });

  it(`Fields mapper should build data for field that not in the dictionary`, () => {
    const data = [{t: 3}];
    const fixed = mapper.buildData(data);

    expect(fixed[0]['t']).toBe(3);
  });
});
