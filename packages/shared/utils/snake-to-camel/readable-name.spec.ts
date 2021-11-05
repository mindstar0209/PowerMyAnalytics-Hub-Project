import * as expect from 'expect';
import {readableName, SAVED_WORDS, validDBName} from './readable-name';
import {Dictionary} from '../../interfaces/dictionary.interface';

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

describe('Valid DB Name', () => {
  const mappings: Dictionary<string> = {
    '': '',
    'word': 'word',
    'snake_word': 'snake_word',
    'snake_word_with_num8ers': 'snake_word_with_num8ers',
    'word_with_ch@r&cters': 'word_with_ch_r_cters',
    'word_with_d.ts': 'word_with_d_ts',
    'word with spaces': 'word_with_spaces',
  };

  Object.keys(mappings).forEach(src => {
    const target = mappings[src];
    it(`Should convert "${src}" to valid db name "${target}"`, () => {
      expect(validDBName(src)).toBe(target);
    });
  });
});