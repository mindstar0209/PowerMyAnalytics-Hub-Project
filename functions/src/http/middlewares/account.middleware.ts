import {RequestHandler} from 'express';
import {AccountsService} from '../../services/accounts.service';

/**
 * Organization middleware when passing organization ID
 */
export const accountMiddleware: RequestHandler = async (req, res, next) => {
  if (!req.organizationSnapshot) {
    res.status(500).send({message: 'Must use organizationMiddleware before accountMiddleware'});
    return;
  }

  // Take account ID from request parameters or query
  const accountId: string = 'accountId' in req.params ? req.params.accountId.toString() : req.query.accountId;

  if (!accountId) {
    res.status(400).send({entity: 'account'});
    return;
  }

  const snapshot = await AccountsService.accountRef(accountId).get();

  if (!snapshot.exists) {
    res.status(404).send({entity: 'account'});
    return;
  }

  req.account = snapshot;

  next();
};
