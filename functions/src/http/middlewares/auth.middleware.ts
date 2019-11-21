import { RequestHandler } from 'express';
import { admin } from '../../../firebase';

const getAuthToken: RequestHandler = (req, res, next) => {
  req.authToken = req.headers.authorization && req.headers.authorization.split(' ')[0] === 'Bearer'
    ? req.headers.authorization.split(' ')[1]
    : null;

  next();
};


export const authMiddleware: RequestHandler = (req, res, next) => {
  getAuthToken(req, res, async () => {
    try {
      req.authId = await admin.auth().verifyIdToken(req.authToken);
      return next();
    } catch (e) {
      return res.sendStatus(401);
    }
  });
};
