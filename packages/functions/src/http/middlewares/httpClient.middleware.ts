import {RequestHandler} from 'express';
import {asyncLocalStorage} from '../async/asyncLocalStorage';

export const httpClientsTimoutMiddleWare: RequestHandler = (req, res, next) => {
  // The report should timeout after ~6min (appscript Script runtime quota) for apps script sources (Data Studio and Google Sheets)
  asyncLocalStorage.run({executionId: req.header('function-execution-id'), signal: null}, () => {
    const controller = new AbortController();
    asyncLocalStorage.enterWith({executionId: req.header('function-execution-id'), signal: controller.signal});
    if (req.query.source && ['google_data_studio', 'google_sheets'].includes(req.query.source as string)) {
      res.locals.timeoutId = setTimeout(() => {
        if (asyncLocalStorage.getStore() !== undefined) {
          controller.abort();
          asyncLocalStorage.disable();
        }
      }, 330 * 1000); // 2-3 seconds might be spent on other's middlewares
    }
    next();
  });
};
export const httpClientsTimoutTerminationMiddleWare: RequestHandler = (req, res, next) => {
  if (res.locals.timeoutId) {
    asyncLocalStorage.disable();
    clearTimeout(res.locals.timeoutId);
  }
  next();
};
