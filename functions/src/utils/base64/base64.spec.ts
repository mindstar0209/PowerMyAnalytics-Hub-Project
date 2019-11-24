import * as expect from 'expect';
import {base64encode} from './base64';

describe('Base64', () => {
  const mapping = {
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
