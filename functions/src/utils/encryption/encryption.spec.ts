import * as expect from 'expect';
import {encrypt, decrypt} from './encryption';

describe('Encryption', () => {
  const src = 'test';

  const e = encrypt(src);
  it(`Should encrypt "${src}" to key "${e}"`, () => {
    expect(e).toBe('GeEmOJkyGMS36I+WevIWKGOoZF8Kh4ukoujsh4GPh7pVKQvDoGMWkCDrKOmBarfxgm+a6GS2Q6DKD+Fc7M+f5A==');
  });

  const d = decrypt(e);
  it(`Should decrypt "${e}" to target "${src}"`, () => {
    expect(d).toBe(src);
  });
});
