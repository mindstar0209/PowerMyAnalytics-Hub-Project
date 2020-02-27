import {RequestHandler} from 'express';

export const optionalMiddleware = (middleware: RequestHandler) => {
  const handler: RequestHandler = async (req, res, next) => {
    try {
      await middleware(req, res, (c) => {
        console.log(c);
        next(c);
      });
    } catch (e) {
      next()
    }
  };

  return handler;
};
