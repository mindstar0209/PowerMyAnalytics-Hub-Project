import {RequestHandler} from 'express';
import {ServerError} from '@pma-functions/shared/src/errors';

export const adminMiddleware: RequestHandler = async (req, res, next) => { 
  const isAdmin = (res && res.locals.userSnapshot ? Boolean(res.locals.userSnapshot.get('isAdmin')) : false);

  if (!isAdmin) {
    throw new ServerError('User is not an administrator');
  }

  next();
};
