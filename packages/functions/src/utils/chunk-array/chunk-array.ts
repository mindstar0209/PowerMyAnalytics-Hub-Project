export function chunkArray(arr: any[], n: number): any[][] {
  return Array.from(Array(Math.ceil(arr.length / n)), (_, i) => arr.slice(i * n, i * n + n));
}

export function* chunkArrayIterator(arr: any[] | Generator, n: number): Generator<any[]> {
  let chunk = [];
  for (const v of arr) {
    chunk.push(v);
    if (chunk.length === n) {
      yield chunk;
      chunk = [];
    }
  }
  if (chunk.length > 0) {
    yield chunk;
  }
}
