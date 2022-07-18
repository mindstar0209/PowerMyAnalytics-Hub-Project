import {ErrorRequestHandler} from 'express';
// eslint-disable-next-line
import 'express-async-errors';

/**
 * General HTTP error middleware
 */
export const errorMiddleware: ErrorRequestHandler = async (e, req, res, next) => {
  const eCode = e.statusCode;

  if (eCode && typeof eCode === 'number' && eCode > 0) {
    console.warn('errorMiddleware', 'Error to client', e.message, eCode);
  } else {
    console.error(e);
  }

  const executionId = req.header('function-execution-id');

  const message = 'message' in e ? e.message : e;

  const code = eCode && eCode > 200 && eCode < 600 ? eCode : 500;
  res.status(code).json(e.entity ? {entity: e.entity, executionId} : {message, executionId});

  next();
};
