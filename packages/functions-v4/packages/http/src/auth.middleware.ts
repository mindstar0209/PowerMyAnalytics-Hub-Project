import {Request, RequestHandler} from 'express';
import {AuthorizationError, NotFoundError} from '@pma-functions/shared/src/errors';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';

const getAuthToken = (req: Request) => {
  const authHeader = req.headers.authorization as string;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }

  throw new AuthorizationError('No valid authorization header');
};

/**
 * Authentication middleware when using firebase id tokens
 */
export function authMiddleware(auth: FirebaseAuth, firestore: FirebaseFirestore): RequestHandler {
  return async (req, res, next) => {
    const token = getAuthToken(req);

    try {
      res.locals.authId = await (auth as any).verifyIdToken(token);
      res.locals.uid = res.locals.authId.uid;
    } catch (e) {
      throw new AuthorizationError('Firebase ID token is invalid');
    }

    try {
      res.locals.userSnapshot = await firestore.collection('users').doc(res.locals.uid).get() as any;
    } catch (e) {
      throw new NotFoundError('user');
    }


    next();
  };
}


/**
 * Authentication middleware when using our own jwt tokens
 */
export function jwtAuthMiddleware(firestore: FirebaseFirestore): RequestHandler {
  return async (req, res, next) => {
    console.info({url: req.url, authorization: req.headers.authorization, body: req.body});

    const token = getAuthToken(req);

    const collection = await firestore
      .collection('users')
      .where('apiToken', '==', token)
      .limit(1)
      .get();

    if (collection.docs.length === 0) {
      throw new AuthorizationError('Failed while verifying OAuth ID token');
    }

    res.locals.userSnapshot = collection.docs[0] as any;
    res.locals.uid = res.locals.userSnapshot.ref.id;

    next();
  };
}


/**
 * Authentication middleware that tries both jwt and firebase
 */
export function anyAuthMiddleware(firestore: FirebaseFirestore, auth: FirebaseAuth): RequestHandler {
  return async (req, res, next) => {
    try {
      await jwtAuthMiddleware(firestore)(req, res, next);
    } catch (e) {
      await authMiddleware(auth, firestore)(req, res, next);
    }
  };
}

