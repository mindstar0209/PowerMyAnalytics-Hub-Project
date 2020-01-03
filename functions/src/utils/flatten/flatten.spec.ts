import * as expect from 'expect';
import {flatten} from './flatten';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

describe('Flatten Objects', () => {
  const mapping: Dictionary<Dictionary[]> = {
    'Shallow Object': [
      {basic: 1, not_deep: true},
      {basic: 1, not_deep: true},
    ],
    'Deep Object': [
      {basic: 1, deep: {deep2: {test: 1}}},
      {basic: 1, deep_deep2_test: 1},
    ],
    'With array': [
      {campaigns: ['id1', 'id2']},
      {}
    ]
  };

  Object.entries(mapping).forEach(([name, [src, tgt]]) => {
    it(`Should correctly flatten a ${name}`, () => {
      expect(JSON.stringify(flatten(src))).toBe(JSON.stringify(tgt));
    });
  });

  it(`Should correctly flatten a With Array if wanted`, () => {
    const src = {campaigns: ['id1', 'id2']};
    expect(JSON.stringify(flatten(src, true))).toBe(JSON.stringify(src));
  });
});
