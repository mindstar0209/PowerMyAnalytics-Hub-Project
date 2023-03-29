const cache: {[key: string]: {value: any; ttl: number}} = {};

export async function cachedMethod<R = any>(
  name: string,
  method: CallableFunction,
  ttl = 24 * 60 * 60 * 1000
): Promise<R> {
  if (!(name in cache) || ttl === 0) {
    console.info('Not loading', name, 'from cache');
    cache[name] = {value: null, ttl: 0};
  }

  const cachedObj = cache[name];

  const now = Date.now();
  if (cachedObj.ttl < now) {
    cachedObj.value = await method();
    cachedObj.ttl = now + ttl;
  }

  return JSON.parse(JSON.stringify(cachedObj.value)); // Passing by reference can cause issues
}
