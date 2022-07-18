import {wait} from '../../../../shared/utils/wait/wait';

export async function retry(callable: CallableFunction, maxTries = 5, delay = 100) {
  let tries = 0;
  let lastError: Error = new Error('never tried');
  while (tries < maxTries) {
    tries++;
    try {
      return await callable();
    } catch (e) {
      console.log('Retry error', e);
      lastError = e;
      await wait(delay);
    }
  }
  throw lastError;
}
