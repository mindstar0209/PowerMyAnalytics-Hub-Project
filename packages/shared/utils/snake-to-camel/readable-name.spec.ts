import * as expect from 'expect';
import {readableName, SAVED_WORDS} from './readable-name';
import {Dictionary} from '../../../../../../shared/interfaces/dictionary.interface';

describe('Readable Name', () => {
  const mappings: Dictionary<string> = {
    'word': 'Word',
    'snake_word': 'Snake Word',
    'Capital_Snake_Word': 'Capital Snake Word',
    'Already Camel Cased': 'Already Camel Cased',
    'CamelCaseJoined': 'Camel Case Joined',
    'ALL_UPPERCASE': 'All Uppercase',
    'metadata_link_site_name': 'Metadata Link Site Name'
  };

  Object.keys(mappings).forEach(src => {
    const target = mappings[src];
    it(`Should convert "${src}" to readable name "${target}"`, () => {
      expect(readableName(src)).toBe(target);
    });
  });

  SAVED_WORDS.forEach(word => {
    // start of string, middle, and end, including white space overlap
    const src = [word, word, word].join('_');
    const target = src.toUpperCase().replace(/_/g, ' ');

    it(`Should convert "${src}" saved word to readable name "${target}"`, () => {
      expect(readableName(src)).toBe(target);
    });
  });
});
