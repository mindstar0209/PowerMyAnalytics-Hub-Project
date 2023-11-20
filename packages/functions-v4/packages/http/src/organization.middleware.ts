import {RequestHandler} from 'express';

import {organizationsService} from '@pma-functions/core/src/services';
import {MissingParamError, SubscriptionExpiredError} from '@pma-functions/shared/src/errors';
import * as httpErrors from 'http-errors';
import {UserRole} from '@pma/shared/types/user';
import {OrganizationDocumentBilling} from '@pma/shared/types/organization';
import {SubscriptionsService} from '@pma-functions/core/src/services/subscriptions/zoho.service';

/**
 * Organization middleware when passing organization ID
 */
export const organizationMiddleware: RequestHandler = async (req, res, next, checkSubscription = true) => {
  if (!res.locals.uid && !res.locals.tokenSnapshot) {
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

  if (!res.locals.organizationSnapshot.exists) {
    throw new httpErrors.NotFound('organization');
  }

  // Check if billing is active
  if (checkSubscription) {
    const billing = res.locals.organizationSnapshot.get('billing') as OrganizationDocumentBilling;
    if (!SubscriptionsService.isActive(billing.status)) {
      throw new SubscriptionExpiredError(billing.subscriptionId, organizationId, res.locals.userSnapshot.get('email'));
    }
  }

  // Check API token organizationId matches the request organizationId
  if (res.locals.tokenSnapshot) {
    const organizationRef: FirebaseFirestore.DocumentReference = res.locals.tokenSnapshot.get('organization');
    if (organizationRef.id !== organizationId) {
      throw new httpErrors.Forbidden('API access token does not belong to the organization');
    }
  } else if (res.locals.uid) {
    const organizationUsers = res.locals.organizationSnapshot.get('users') as Record<string, UserRole>;
    if (!(res.locals.uid in organizationUsers)) {
      throw new httpErrors.Forbidden(
        'You are not part of this organization, please check your access token or organization ID'
      );
    }
  }

  next();
};
