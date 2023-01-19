// returns Generator<any>
export function* flatArray<T extends any[]>(array: T[] | Generator<T | Generator<T[number]>>, depth = 1): T[number] {
  for (const item of array) {
    if (depth > 0 && Array.isArray(item)) {
      yield* flatArray(item, depth - 1);
    } else {
      yield item;
    }
  }
}

export function flatArrayList<T extends any[]>(array: T[], depth = 1): T {
  return Array.from(flatArray<T>(array, depth)) as T;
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
