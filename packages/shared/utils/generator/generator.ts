// returns Generator<any>
type Iterable<T> = T[] | Generator<T>;

export function* flatArray(array: Iterable<Iterable<any>>, depth = 1): any {
  for (const item of array) {
    if (depth > 0 && isIterable(item)) {
      yield* flatArray(item, depth - 1);
    } else {
      yield item;
    }
  }
}

export function flatArrayList(array: any[][], depth = 1): any[] {
  return Array.from(flatArray(array, depth));
}

export function* mapGenerator<T, R>(
  generator: Generator<T> | Array<any>,
  mapper: (d: T, i: number) => R
): Generator<R> {
  let index = 0;
  for (const val of generator) {
    yield mapper(val, index);
    index++;
  }
}

export async function* mapAsyncGenerator<T = any, R = any>(
  generator: AsyncGenerator<T>,
  mapper: (d: T, i: number) => R
): AsyncGenerator<R> {
  let index = 0;
  for await (const val of generator) {
    yield mapper(val, index);
    index++;
  }
}

export function* filterGenerator(generator: Generator | Array<any>, filter: (d: any) => boolean) {
  for (const val of generator) {
    if (filter(val)) {
      yield val;
    }
  }
}

export async function* filterAsyncGenerator(generator: AsyncGenerator<any>, filter: (d: any) => boolean) {
  for await (const val of generator) {
    if (filter(val)) {
      yield val;
    }
  }
}

export async function* interfaceGenerator(obj: {[Symbol.asyncIterator](): AsyncIterableIterator<string>}) {
  for await (const val of obj) {
    yield val;
  }
}

export function isIterable(obj: any) {
  return !(typeof obj === 'string') && typeof obj[Symbol.iterator] === 'function';
}

export function isAsyncIterable(obj: any) {
  return typeof obj[Symbol.asyncIterator] === 'function';
}

export async function* combineGenerators(...iterators: (Iterable<any> | AsyncGenerator<any>)[]): AsyncGenerator<any> {
  for await (const iterator of iterators) {
    for await (const datum of iterator) {
      yield datum;
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-empty-function
export async function* emptyAsyncGenerator() {}

export async function* arrayToAsyncGenerator<T>(array: T[]): AsyncGenerator<T> {
  for (const element of array) {
    yield element;
  }
}

export async function asyncGeneratorToArray<T>(generator: AsyncGenerator<T>): Promise<T[]> {
  const arr = [];
  for await (const element of generator) {
    arr.push(element);
  }
  return arr;
}

export async function* sliceAsyncGenerator<T>(
  generator: AsyncGenerator<T>,
  start: number,
  end: number
): AsyncGenerator<T> {
  let i = 0;
  for await (const datum of generator) {
    if (i >= start) {
      yield datum;
    }
    i++;

    if (i > end) {
      // Exhaust generator and cleanup
      generator.return(null);
    }
  }
}
