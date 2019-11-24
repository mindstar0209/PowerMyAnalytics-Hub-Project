import {RequestHandler} from 'express';
import {admin} from '../../../firebase';

const getAuthToken: RequestHandler = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    req.authToken = authHeader.split(' ')[1]
  }

  next();
};

/**
 * Authentication middleware when using firebase id tokens
 */
export const authMiddleware: RequestHandler = (req, res, next) => {
  getAuthToken(req, res, async () => {
    try {
      req.authId = await admin.auth().verifyIdToken(req.authToken);
      req.uid = req.authId.uid;
      next();
      return;
    } catch (e) {
      console.error('No Firebase ID token was passed as a Bearer token in the Authorization header.',
        'Make sure you authorize your request by providing the following HTTP header:',
        'Authorization: Bearer <Firebase ID Token>',
        'or by passing a "__session" cookie.');
      return res.sendStatus(401).send({message: 'No Firebase ID token was passed'});
    }
  });
};

/**
 * Authentication middleware when using our own jwt tokens
 */
export const jwtAuthMiddleware: RequestHandler = (req, res, next) => {
  getAuthToken(req, res, async () => {
    const collection = await admin.firestore()
      .collection('users')
      .where('apiToken', '==', req.authToken)
      .limit(1)
      .get();

    if (!collection.docs.length) {
      console.error('Error while verifying Non-Firebase ID token:', req.authToken);
      return res.status(401).send({message: 'Couldn\'t verify id token'});
    }

    req.userSnapshot = collection.docs[0];
    req.uid = req.userSnapshot.ref.id;

    next();
    return;
  });
};
