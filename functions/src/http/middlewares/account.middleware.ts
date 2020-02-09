import {RequestHandler} from 'express';
import {AccountsService} from '../../services/accounts.service';
import {BadRequestError, NotFoundError, ServerError} from '../../utils/errors/errors';

/**
 * Organization middleware when passing organization ID
 */
export const accountMiddleware: RequestHandler = async (req, res, next) => {
  console.log("accountMiddleware");

  if (!req.organizationSnapshot) {
    throw new ServerError('Must use organizationMiddleware before accountMiddleware');
  }

  // Take account ID from request parameters or query
  const accountId: string = 'accountId' in req.params ? req.params.accountId.toString() : req.query.accountId;

  console.log({accountId});

  if (!accountId) {
    throw new BadRequestError('Missing accountId');
  }

  const snapshot = await AccountsService.accountRef(accountId).get();

  if (!snapshot.exists) {
    throw new NotFoundError('Account doesn\'t exist');
  }

  req.accountSnapshot = snapshot;

  next();
};
