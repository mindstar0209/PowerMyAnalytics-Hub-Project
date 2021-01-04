export function chunkArray(arr: any[], n: number): any[][] {
  return Array.from(Array(Math.ceil(arr.length / n)), (_, i) => arr.slice(i * n, i * n + n));
}
