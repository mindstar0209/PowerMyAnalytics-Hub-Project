import * as expect from 'expect';
import {decrypt, encrypt} from './encryption';

describe('Encryption', () => {
  const src = 'test';

  let e: string;
  it(`Should encrypt "${src}"`, () => {
    e = encrypt(src);
    expect(e).toBe(
      '19e12638993218c4b7e88f967af2162863a8645f0a878ba4a2e8ec87818f87ba55290bc3a063169020eb28e9816ab7f1826f9ae864b643a0ca0fe15ceccf9fe4'
    );
  });

  it(`Should decrypt to target "${src}"`, () => {
    expect(e).toBeDefined();

    const d = decrypt(e);
    expect(d).toBe(src);
  });
});
