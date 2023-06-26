import {RequestHandler} from 'express';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';
import * as httpErrors from 'http-errors';
import express from 'express';

const getAuthToken = (req: express.Request) => {
  const authHeader = req.headers.authorization as string;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }

  throw new httpErrors.Unauthorized('No valid authorization header');
};

/**
 * Authentication middleware when using firebase id tokens
 */
export function authMiddleware(auth: FirebaseAuth, firestore: FirebaseFirestore): RequestHandler {
  return async (req: express.Request, res: express.Response, next) => {
    const token = getAuthToken(req);

    try {
      res.locals.authId = await (auth as any).verifyIdToken(token);
      res.locals.uid = res.locals.authId.uid;
    } catch (e) {
      throw new httpErrors.Unauthorized('Firebase ID token is invalid');
    }

    try {
      res.locals.userSnapshot = (await firestore.collection('users').doc(res.locals.uid).get()) as any;
    } catch (e) {
      throw new httpErrors.NotFound('user');
    }

    next();
  };
}

/**
 * Authentication middleware when using our own jwt tokens
 */
export function jwtAuthMiddleware(firestore: FirebaseFirestore): RequestHandler {
  return async (req: express.Request, res: express.Response, next) => {
    console.info({url: req.url, authorization: req.headers.authorization, body: req.body});

    const token = getAuthToken(req);

    const collection = await firestore.collection('users').where('apiToken', '==', token).limit(1).get();

    if (collection.docs.length === 0) {
      throw new httpErrors.Unauthorized('Failed while verifying OAuth ID token');
    }

    res.locals.userSnapshot = collection.docs[0] as any;
    res.locals.uid = res.locals.userSnapshot.ref.id;

    next();
  };
}

/**
 * Authentication middleware when using internal routing secret key
 */
export function internalRoutingAuthMiddleware(): RequestHandler {
  return async (req: express.Request, res: express.Response, next) => {
    console.info({url: req.url, authorization: req.headers.authorization, body: req.body});

    const token = getAuthToken(req);

    if (token !== 'c4e71a83-0eca-4a26-b591-a78c059bb400') {
      // TODO use value from secret manager
      throw new httpErrors.Unauthorized('Routing secret is invalid');
    }

    res.locals.internal = true;

    if ('usage' in req.headers && req.headers.usage === 'ignore') {
      res.locals.ignoreUsage = true;
    }

    res.locals.uid = req.headers.uid as string;

    next();
  };
}

/**
 * Authentication middleware that tries both jwt, firebase and internal routing
 */
export function anyAuthMiddleware(firestore: FirebaseFirestore, auth: FirebaseAuth): RequestHandler {
  return async (req: express.Request, res: express.Response, next) => {
    try {
      await jwtAuthMiddleware(firestore)(req, res, next);
    } catch (e) {
      try {
        await authMiddleware(auth, firestore)(req, res, next);
      } catch (e) {
        await internalRoutingAuthMiddleware()(req, res, next);
      }
    }
  };
}
