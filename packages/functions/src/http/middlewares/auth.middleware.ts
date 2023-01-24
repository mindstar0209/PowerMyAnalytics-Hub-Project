import {Request, RequestHandler} from 'express';
import {admin} from '../../firebase';
import {AuthorizationError, NotFoundError} from '../../utils/errors/errors';
// import {UsersService} from '../../services/users.service';
import {getAuth} from 'firebase-admin/auth';

export const getAuthToken = (req: Request) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }

  throw new AuthorizationError('No valid authorization header');
};

export const jwtTokenMiddleware: RequestHandler = async (req, res, next) => {
  // const token = getAuthToken(req);
  const token =
    'eyJhbGciOiJSUzI1NiIsImtpZCI6ImQwNTU5YzU5MDgzZDc3YWI2NDUxOThiNTIxZmM4ZmVmZmVlZmJkNjIiLCJ0eXAiOiJKV1QifQ.eyJuYW1lIjoiVGFsIEdyeW5iYXVtIiwicGljdHVyZSI6Imh0dHBzOi8vbGgzLmdvb2dsZXVzZXJjb250ZW50LmNvbS9hL0FFZEZUcDRFS3E3S3RyRGh5MTF0aUlLZjNVVTB0cDdhNm9kX0JyNzhxS0d3PXM5Ni1jIiwiaXNzIjoiaHR0cHM6Ly9zZWN1cmV0b2tlbi5nb29nbGUuY29tL3Bvd2VyLW15LWFuYWx5dGljcyIsImF1ZCI6InBvd2VyLW15LWFuYWx5dGljcyIsImF1dGhfdGltZSI6MTY3Mzk1MTg4MywidXNlcl9pZCI6ImlZMnhOWFFLOFloNU1YV2wySkdFVlY4cjBtazEiLCJzdWIiOiJpWTJ4TlhRSzhZaDVNWFdsMkpHRVZWOHIwbWsxIiwiaWF0IjoxNjczOTUxODgzLCJleHAiOjE2NzM5NTU0ODMsImVtYWlsIjoidGFsLmdyeW5iYXVtQHBvd2VybXlhbmFseXRpY3MuY29tIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsImZpcmViYXNlIjp7ImlkZW50aXRpZXMiOnsiZ29vZ2xlLmNvbSI6WyIxMTUwMzM5Mzg0NzQxMTY0MDQ3NDkiXSwiZW1haWwiOlsidGFsLmdyeW5iYXVtQHBvd2VybXlhbmFseXRpY3MuY29tIl19LCJzaWduX2luX3Byb3ZpZGVyIjoiZ29vZ2xlLmNvbSJ9fQ.BQuI9sMUxDuRzXv22eCbpGk65tp4Cm3yzmhRZstV5nrv5_kourgjIRz2DmKoMT_MHggCnnUVRbrUZNylRig2CntyN26z1ob6sFshELze6QfqE60OO5Sp8PQhvucr4jU1dvYlFFn4iwwKgDmARaWt50WbxcI_DcVu-azZLoHLSJLyvhtmGZvxeRUvUXNSi4a2PCvgPDpwSkk_ujV0HgjU6J0egccVR8V9XLSj9JR2Fwp78NCqOQavAeqZ9P5lExQFi-URHd_Z8U4NJlZTuF8_ywbvLUppzO65HQdDncQuPcpjROqNXjw_R8ocaYrqoiI1gYEhI-sn-YGI2tRmC14cXw';

  req.authId = await getAuth()
    .verifyIdToken(token)
    .catch(error => {
      throw new AuthorizationError('Firebase jwt token is invalid');
    });

  const uid = req.authId.uid;
  console.log(uid);
  next();
};
// Grab the text parameter.
// const original = req.query.text;
// Push the new message into Firestore using the Firebase Admin SDK.
// Send back a message that we've successfully written the message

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

  try {
  } catch (e) {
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

  try {
    const collection = await admin.firestore().collection('users').where('apiToken', '==', token).limit(1).get();

    if (collection.docs.length === 0) {
      throw new AuthorizationError('Failed while verifying OAuth ID token');
    }

    req.userSnapshot = collection.docs[0];
    req.uid = req.userSnapshot.ref.id;
  } catch (e) {
    throw new AuthorizationError('Failed while verifying OAuth ID token');
  }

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
    throw new AuthorizationError('API access token is invalid');
  }

  req.tokenSnapshot = collection.docs[0];

  next();
};

/**
 * Authentication middleware that tries both jwt, firebase, and API tokens
 */
export const anyAuthMiddleware: RequestHandler = async (req, res, next) => {
  try {
    await jwtAuthMiddleware(req, res, next);
  } catch (e) {
    try {
      await authMiddleware(req, res, next);
    } catch (e) {
      await apiAuthMiddleware(req, res, next);
    }
  }
};
