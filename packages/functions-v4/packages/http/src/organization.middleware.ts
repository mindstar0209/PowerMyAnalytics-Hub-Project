import {RequestHandler} from 'express';

import {organizationsService} from '@pma-functions/core/src/services';
import {MissingParamError} from '@pma-functions/shared/src/errors';
import * as httpErrors from 'http-errors';

/**
 * Organization middleware when passing organization ID
 */
export const organizationMiddleware: RequestHandler = async (req, res, next, checkSubscription = true) => {
  if (!res.locals.uid) {
    throw new httpErrors.InternalServerError('Must use an authMiddleware before accountMiddleware');
  }

  // Take organization ID from request parameters or query
  const organizationId: string = (
    'organizationId' in req.params ? req.params.organizationId.toString() : req.query.organizationId
  ) as string;

  if (!organizationId) {
    throw new MissingParamError('organization');
  }

  console.log('organizationId', organizationId);
  res.locals.organizationSnapshot = await organizationsService.get(organizationId);

  // Check if billing is active
  if (checkSubscription) {
    console.log(checkSubscription);
    // TODO
    // import {OrganizationDocumentBilling} from '@pma/shared/types/organization';
    // import {SubscriptionsService} from '../../services/subscriptions/zoho.service';
    // const billing = snapshot.get('billing') as OrganizationDocumentBilling;
    // if (!SubscriptionsService.isActive(billing.status)) {
    //   throw new SubscriptionExpiredError(billing.subscriptionId, organizationId, res.locals.userSnapshot.get('email'));
    // }
  }

  next();
};
