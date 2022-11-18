import {RequestHandler} from 'express';
import * as httpErrors from 'http-errors';

export const adminMiddleware: RequestHandler = async (req, res, next) => {
  const isAdmin = res && res.locals.userSnapshot ? Boolean(res.locals.userSnapshot.get('isAdmin')) : false;

  if (!isAdmin) {
    throw new httpErrors.InternalServerError('User is not an administrator');
  }

  next();
};
