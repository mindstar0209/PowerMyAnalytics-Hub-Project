import {RequestHandler} from 'express';
import {FirebaseFirestore} from '@firebase/firestore-types';
import * as httpErrors from 'http-errors';

export function accountMiddleware(firestore: FirebaseFirestore): RequestHandler {
  return async (req, res, next) => {
    if (!res.locals.organizationSnapshot) {
      throw new httpErrors.InternalServerError('Must use organizationMiddleware before accountMiddleware');
    }

    // Take account ID from request body or parameters or query
    let accountId;

    if ('accountId' in req.params) {
      accountId = req.params.accountId.toString();
    } else if ('accountId' in req.query) {
      accountId = req.query.accountId as string;
    } else if (req.body && 'accountId' in req.body) {
      accountId = req.body.accountId.toString();
    }

    console.log({accountId});

    if (!accountId) {
      throw new httpErrors.BadRequest('Missing accountId');
    }

    if (accountId === 'DUMMY_ACCOUNT_ID') {
      res.locals.accountSnapshot = null;
    } else {
      const accountRef = firestore.collection('accounts').doc(accountId);
      const snapshot = await accountRef.get();

      if (!snapshot.exists) {
        const type = accountId.split('-')[0];
        const link = `https://hub.powermyanalytics.com/organizations/${res.locals.organizationSnapshot.id}/providers?provider=${type}`;
        throw new httpErrors.NotFound(`Account doesn't exist. Please reconnect at ${link}`);
      }

      res.locals.accountSnapshot = snapshot as any;
    }

    next();
  };
}
