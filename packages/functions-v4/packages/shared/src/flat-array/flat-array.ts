// returns Generator<any>
export function* flatArray(array: any[][] | Generator<any[] | Generator<any>>, depth = 1): any {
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

export function* mapGenerator<T, R>(generator: Generator<T> | Array<any>, mapper: CallableFunction): Generator<R> {
  for (const val of generator) {
    yield mapper(val);
  }
}

export function* filterGenerator(generator: Generator | Array<any>, filter: CallableFunction) {
  for (const val of generator) {
    if (filter(val)) {
      yield val;
    }
  }
}

export function isIterable(obj: any) {
  return !(typeof obj === 'string') && typeof obj[Symbol.iterator] === 'function';
}
