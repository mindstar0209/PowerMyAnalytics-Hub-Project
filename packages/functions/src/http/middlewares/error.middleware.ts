import {ErrorRequestHandler} from 'express';
// eslint-disable-next-line
import 'express-async-errors';
import {asyncLocalStorage} from '../async/asyncLocalStorage';

/**
 * General HTTP error middleware
 */
export const errorMiddleware: ErrorRequestHandler = async (e, req, res, next) => {
  asyncLocalStorage.disable();
  if (res.locals.timeoutId) {
    clearTimeout(res.locals.timeoutId);
  }
  if (e.code && typeof e.code === 'number' && e.code > 0) {
    console.warn('errorMiddleware', 'Error to client', e.message, e.code);
  } else {
    console.error(e);
  }

  const executionId = req.header('function-execution-id');

  const message = 'message' in e ? e.message : e;

  const code = e.code && e.code > 200 && e.code < 600 ? e.code : 500;
  res.status(code).json(e.entity ? {entity: e.entity, executionId} : {message, executionId});

  next();
};
