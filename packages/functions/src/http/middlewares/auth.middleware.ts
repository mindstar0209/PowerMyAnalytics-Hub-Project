import {Request, RequestHandler} from 'express';
import {admin} from '../../firebase';
import {UsersService} from '../../services/users.service';
import {AuthorizationError, NotFoundError} from '../../utils/errors/errors';
import * as crypto from 'crypto';
import {asyncLocalStorage} from '../async/asyncLocalStorage';

require('dotenv').config();

const getAuthToken = (req: Request) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  asyncLocalStorage.disable();
  throw new AuthorizationError('No valid authorization header');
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
    asyncLocalStorage.disable();
    throw new AuthorizationError('Firebase ID token is invalid');
  }

  try {
    req.userSnapshot = await UsersService.userRef(req.uid).get();
  } catch (e) {
    asyncLocalStorage.disable();
    throw new NotFoundError('user');
  }

  next();
};

/**
 * Authentication middleware when using our own jwt tokens
 */
export const jwtAuthMiddleware: RequestHandler = async (req, res, next) => {
  console.info({url: req.url, authorization: req.headers.authorization, body: req.body});

  const token = getAuthToken(req);

  const collection = await admin.firestore().collection('users').where('apiToken', '==', token).limit(1).get();

  if (collection.docs.length === 0) {
    asyncLocalStorage.disable();
    throw new AuthorizationError('Failed while verifying OAuth ID token');
  }

  req.userSnapshot = collection.docs[0];
  req.uid = req.userSnapshot.ref.id;

  next();
};

/**
 * Authentication middleware when using organization-level access tokens for API
 */
export const apiAuthMiddleware: RequestHandler = async (req, res, next) => {
  console.info({url: req.url, authorization: req.headers.authorization, body: req.body});

  const token = getAuthToken(req);

  const collection = await admin.firestore().collection('tokens').where('apiToken', '==', token).limit(1).get();

  if (collection.docs.length === 0) {
    asyncLocalStorage.disable();
    throw new AuthorizationError('API access token is invalid');
  }

  req.tokenSnapshot = collection.docs[0];

  next();
};

/**
 * Authentication middleware when using internal routing secret key
 */
export const internalRoutingAuthMiddleware: RequestHandler = async (req, res, next) => {
  console.info({url: req.url, authorization: req.headers.authorization, body: req.body});

  const token = getAuthToken(req);

  const internalRoutingKey = process.env.INTERNAL_ROUTING_KEY!;

  let isValidRouting = false;
  if (token.length === internalRoutingKey.length) {
    const encoder = new TextEncoder();
    const encodedToken = encoder.encode(token);
    const encodedRoutingKey = encoder.encode(internalRoutingKey);

    isValidRouting = crypto.timingSafeEqual(encodedToken, encodedRoutingKey);
  }

  if (!isValidRouting) {
    asyncLocalStorage.disable();
    throw new AuthorizationError('Routing token is invalid');
  }

  req.internal = true;

  if ('usage' in req.headers && req.headers.usage === 'ignore') {
    req.ignoreUsage = true;
  }

  req.uid = req.headers.uid as string;

  try {
    req.userSnapshot = await UsersService.userRef(req.uid).get();
  } catch (e) {
    asyncLocalStorage.disable();
    throw new NotFoundError('user');
  }

  next();
};

/**
 * Authentication middleware that tries both jwt, firebase, API tokens and internal routing
 */
export const anyAuthMiddleware: RequestHandler = async (req, res, next) => {
  try {
    await jwtAuthMiddleware(req, res, next);
  } catch (e) {
    try {
      await authMiddleware(req, res, next);
    } catch (e) {
      try {
        await apiAuthMiddleware(req, res, next);
      } catch (e) {
        await internalRoutingAuthMiddleware(req, res, next);
      }
    }
  }
};
