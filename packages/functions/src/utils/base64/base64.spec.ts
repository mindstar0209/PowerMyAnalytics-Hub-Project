import * as expect from 'expect';
import {base64encode} from './base64';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

describe('Base64', () => {
  const mapping: Dictionary<string> = {
    'test': 'dGVzdA==',
    'Test': 'VGVzdA==',
    'VGVzdA==': 'VkdWemRBPT0=',
  };

  Object.keys(mapping).forEach(src => {
    const tgt = mapping[src];
    it(`Should correctly encode "${src}" to "${tgt}"`, () => {
      expect(base64encode(src)).toBe(tgt);
    });
  });
});
