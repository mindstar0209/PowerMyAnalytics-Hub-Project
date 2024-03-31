import {chunkArray, chunkArrayIterator} from './chunk-array';
import {asyncGeneratorToArray} from '../generator/generator';


describe('Chunk Array', () => {
  it(`Chunk empty array should return an empty array`, () => {
    expect(chunkArray([], 5).length).toBe(0);
  });

  it(`Chunk array size 10 into 5 arrays size 2`, () => {
    const fullArray = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const chunked = chunkArray(fullArray, 2);
    expect(chunked.length).toBe(5);
    fullArray.forEach((v, i) => {
      expect(chunked[Math.floor(i / 2)][i % 2]).toBe(v);
    });
    chunked.forEach(c => {
      expect(c.length).toBe(2);
    });
  });

  it(`Chunk array iterator size 10 into 5 arrays size 2`, async () => {
    const fullArray = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const chunked = await asyncGeneratorToArray(chunkArrayIterator(fullArray, 2));
    expect(chunked.length).toBe(5);
    fullArray.forEach((v, i) => {
      expect(chunked[Math.floor(i / 2)][i % 2]).toBe(v);
    });
    chunked.forEach(c => {
      expect(c.length).toBe(2);
    });
  });
});
