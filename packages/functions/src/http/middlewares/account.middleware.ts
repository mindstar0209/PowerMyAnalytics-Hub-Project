import {RequestHandler} from 'express';
import {BadRequestError, NotFoundError, ServerError} from '../../utils/errors/errors';
import {accountsService} from '../../services';
import {asyncLocalStorage} from '../async/asyncLocalStorage';

/**
 * Account middleware when passing account ID
 */
export const accountMiddleware: RequestHandler = async (req, res, next) => {
  if (!req.organizationSnapshot) {
    throw new ServerError('Must use organizationMiddleware before accountMiddleware');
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
    asyncLocalStorage.disable();
    throw new BadRequestError('Missing accountId');
  }

  const snapshot = await accountsService.accountRef(accountId).get();

  if (!snapshot.exists) {
    asyncLocalStorage.disable();
    const type = accountId.split('-')[0];
    const link = `https://hub.powermyanalytics.com/organizations/${req.organizationSnapshot.id}/providers?provider=${type}`;
    throw new NotFoundError(`Account doesn't exist. Please reconnect at ${link}`);
  }

  req.accountSnapshot = snapshot;

  next();
};
