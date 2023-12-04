import {AsyncLocalStorage} from 'async_hooks';
import {CodedError} from '../../utils/errors/errors';
// Store and utilize execution id during 1 http call
export const asyncLocalStorage = new AsyncLocalStorage();

export function checkAsyncLocalStorageForTimeout() {
  // The report should timeout after ~6min (appscript Script runtime quota) for apps script sources (Data Studio and Google Sheets)
  if (asyncLocalStorage.getStore() === undefined) {
    throw new CodedError(503, 'Timeout: The request has timed out');
  }
  console.info(`Polling report executionId ${asyncLocalStorage.getStore()}`);
}
