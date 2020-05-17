export function* flatArray(array: any[][], depth = 1): Generator<any> {
  for (const item of array) {
    if (depth > 0 && Array.isArray(item)) {
      yield* flatArray(item, depth - 1);
    } else {
      yield item;
    }
  }
}

export function flatArrayList(array: any[][], depth = 1): any[] {
  return Array.from(flatArray(array, depth));
}
