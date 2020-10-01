import {RequestHandler} from 'express';
import {ServerError} from '../../utils/errors/errors';

/**
 * Application middleware when passing appSecret
 */
export const applicationMiddleware: RequestHandler = async (req, res, next, checkSubscription = true) => {
  if (!req.query.appSecret) {
    throw new ServerError('Must supply appSecret');
  }

  req.applicationSnapshot = true;

  next();
};
