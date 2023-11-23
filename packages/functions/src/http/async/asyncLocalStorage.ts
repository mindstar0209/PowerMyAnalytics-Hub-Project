import {AsyncLocalStorage} from 'async_hooks';
// Store and utilize execution id during 1 http call
export const asyncLocalStorage = new AsyncLocalStorage();
