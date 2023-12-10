import {AsyncLocalStorage} from 'async_hooks';
import {CodedError} from '../../utils/errors/errors';
import fetch from 'node-fetch';
// Store and utilize execution id during 1 http call
export const asyncLocalStorage = new AsyncLocalStorage();

export function checkAsyncLocalStorageForTimeout() {
  // The report should timeout after ~6min (appscript Script runtime quota) for apps script sources (Data Studio and Google Sheets)
  if (asyncLocalStorage.getStore() === undefined) {
    throw new CodedError(503, 'Timeout: The request has timed out');
  }
  console.info(`Polling report executionId ${JSON.stringify(asyncLocalStorage.getStore())}`);
}

export function getAbortControllerSignal() {
  const store = asyncLocalStorage.getStore();
  if (store !== undefined) return (store as any).signal;
  return null;
}

export function waitWithSignal(ms: number) {
  const signal = getAbortControllerSignal();
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      resolve(true);
    }, ms);

    if (signal) {
      // Listen for abort event
      signal.addEventListener('abort', () => {
        // Clear the timeout when abort is called
        clearTimeout(timeoutId);
        reject(new CodedError(503, 'Timeout: The request has timed out'));
      });
    }
  });
}

export function fetchWithSignal(url: string, init?: RequestInit) {
  const options = {...init, signal: getAbortControllerSignal()};
  return fetch(url, options as any);
}
