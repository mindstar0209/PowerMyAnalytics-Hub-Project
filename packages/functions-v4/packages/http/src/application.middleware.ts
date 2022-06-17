import {RequestHandler} from 'express';
import {ServerError} from '@pma-functions/shared/src/errors';

/**
 * Application middleware when passing appSecret
 */
export const applicationMiddleware: RequestHandler = async (req, res, next) => {
  const appSecret = '0d6c6d3a-1127-40b8-b180-c27294ac8f96';

  if (!req.query.appSecret) {
    throw new ServerError('Must supply appSecret');
  }

  if (req.query.appSecret !== appSecret) {
    throw new ServerError('Invalid appSecret');
  }

  res.locals.applicationSnapshot = true;
  next();
};
