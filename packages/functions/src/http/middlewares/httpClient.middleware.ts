import {RequestHandler} from 'express';
import {asyncLocalStorage} from '../async/asyncLocalStorage';
import {CodedError} from '../../utils/errors/errors';

export const httpClientsTimoutMiddleWare: RequestHandler = async (req, res, next) => {
  // The report should timeout after 60 seconds for apps script sources (Data Studio and Google Sheets)
  asyncLocalStorage.run(req.header('function-execution-id'), () => {
    if (req.query.source && ['google_data_studio', 'google_sheets'].includes(req.query.source as string)) {
      res.locals.timeoutId = setTimeout(() => {
        if (asyncLocalStorage.getStore() !== undefined) {
          asyncLocalStorage.disable();
          next(new CodedError(503, 'Timeout: The request has timed out'));
        }
      }, 57000); // 2-3 seconds might be spent on other's middlewares
    }
    next();
  });
};
