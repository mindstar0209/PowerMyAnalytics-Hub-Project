// returns Generator<any>
export function* flatArray(array: any[][], depth = 1): any {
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

export function* mapGenerator(generator: Generator | Array<any>, mapper: CallableFunction) {
  for (const val of generator) {
    yield mapper(val);
  }
}
