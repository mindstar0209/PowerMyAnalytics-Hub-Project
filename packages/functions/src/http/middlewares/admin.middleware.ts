import {RequestHandler} from 'express';
import {ServerError} from '../../utils/errors/errors';

export const adminMiddleware: RequestHandler = async (req, res, next) => { 
  const isAdmin = (req && req.userSnapshot ? Boolean(req.userSnapshot.get('isAdmin')) : false);

  if (!isAdmin) {
    throw new ServerError('User is not an administrator');
  }

  next();
};
