import {RequestHandler} from 'express';
import {AccountsService} from '../../services/accounts.service';
import {BadRequestError, NotFoundError, ServerError} from '../../utils/errors/errors';

/**
 * Account middleware when passing account ID
 */
export const accountMiddleware: RequestHandler = async (req, res, next) => {
  if (!req.organizationSnapshot) {
    throw new ServerError('Must use organizationMiddleware before accountMiddleware');
  }

  // Take account ID from request parameters or query
  const accountId: string = 'accountId' in req.params ? req.params.accountId.toString() : req.query.accountId as string;

  console.log({accountId});

  if (!accountId) {
    throw new BadRequestError('Missing accountId');
  }

  const snapshot = await AccountsService.accountRef(accountId).get();

  if (!snapshot.exists) {
    const type = accountId.split('-')[0];
    const link = `https://hub.powermyanalytics.com/organizations/${req.organizationSnapshot.id}/providers?provider=${type}`;
    throw new NotFoundError(`Account doesn't exist. Please reconnect at ${link}`);
  }

  req.accountSnapshot = snapshot;

  next();
};
