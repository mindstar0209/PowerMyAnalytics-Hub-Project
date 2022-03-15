import {RequestHandler} from 'express';
import {Role, RoleAction} from '../../utils/permission/role';
import {UserRole} from '../../../../shared/types/user';
import {OrganizationDocumentBilling} from '../../../../shared/types/organization';
import {SubscriptionsService} from '../../services/subscriptions/zoho.service';
import {EntityNotFoundError, MissingParamError, ServerError, SubscriptionExpiredError} from '../../utils/errors/errors';
import {organizationsService} from '../../services';

/**
 * Organization middleware when passing organization ID
 */
export const organizationMiddleware: RequestHandler = async (req, res, next, checkSubscription = true) => {
  if (!req.uid) {
    throw new ServerError('Must use an authMiddleware before accountMiddleware');
  }

  // Take organization ID from request parameters or query
  const organizationId: string = ('organizationId' in req.params ? req.params.organizationId.toString() : req.query.organizationId) as string;

  if (!organizationId) {
    throw new MissingParamError('organization');
  }

  console.log('organizationId', organizationId);

  const snapshot = await organizationsService.organizationRef(organizationId).get();

  if (!snapshot.exists) {
    throw new EntityNotFoundError('organization');
  }

  req.organizationSnapshot = snapshot;

  // Check if billing is active
  if (checkSubscription) {
    const billing = snapshot.get('billing') as OrganizationDocumentBilling;
    if (!SubscriptionsService.isActive(billing.status)) {
      throw new SubscriptionExpiredError(billing.subscriptionId, organizationId, req.userSnapshot.get('email'));
    }
  }


  next();
};

// @ts-ignore
export const organizationMiddlewareNoSubscriptionCheck: RequestHandler = (req, res, next) => organizationMiddleware(req, res, next, false);

/**
 * Organization middleware when passing organization ID
 */
export const permissionMiddleware = (action: RoleAction): RequestHandler => {
  return (req, res, next) => {
    if (!req.uid) {
      res.status(500).send({message: 'Must use organizationMiddleware before permissionMiddleware'});
      return;
    }

    const userRole: UserRole = req.organizationSnapshot.get('users')[req.uid];
    const userIsAdmin = req.userSnapshot.get('isAdmin') || false;

    if (!Role.can(action, userRole) && !userIsAdmin) {
      res.sendStatus(403);
      return;
    }

    next();
  };
};
