import {Request, RequestHandler} from 'express';
import {admin} from '../../../firebase';
import {AuthorizationError, BadRequestError} from '../../utils/errors/errors';

const getAuthToken = (req: Request) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1]
  }

  throw new BadRequestError('No valid authorization header');
};

/**
 * Authentication middleware when using firebase id tokens
 */
export const authMiddleware: RequestHandler = async (req, res, next) => {
  const token = getAuthToken(req);

  try {
    req.authId = await admin.auth().verifyIdToken(token);
    req.uid = req.authId.uid;
  } catch (e) {
    throw new AuthorizationError('Firebase ID token is invalid');
  }

  next();
};

/**
 * Authentication middleware when using our own jwt tokens
 */
export const jwtAuthMiddleware: RequestHandler = async (req, res, next) => {
  const token = getAuthToken(req);

  const collection = await admin.firestore()
    .collection('users')
    .where('apiToken', '==', token)
    .limit(1)
    .get();

  if (!collection.docs.length) {
    throw new AuthorizationError('Failed while verifying Non-Firebase ID token:');
  }

  req.userSnapshot = collection.docs[0];
  req.uid = req.userSnapshot.ref.id;

  next();
};

/**
 * Authentication middleware that tries both jwt and firebase
 */
export const anyAuthMiddleware: RequestHandler = async (req, res, next) => {
  try {
    await jwtAuthMiddleware(req, res, next);
  } catch (e) {
    await authMiddleware(req, res, next);
  }
};

/**
 * Optional authentication middleware that tries both jwt and firebase
 */
export const optionalAuthMiddleware: RequestHandler = async (req, res, next) => {
  try {
    await anyAuthMiddleware(req, res, next);
  } catch (e) {
    next()
  }
};
