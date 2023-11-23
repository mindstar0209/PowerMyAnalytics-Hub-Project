import {RequestHandler} from 'express';
import {Role, RoleAction} from '../../utils/permission/role';
import {UserRole} from '../../../../shared/types/user';
import {OrganizationDocumentBilling} from '../../../../shared/types/organization';
import {SubscriptionsService} from '../../services/subscriptions/zoho.service';
import {
  EntityNotFoundError,
  ForbiddenError,
  MissingParamError,
  ServerError,
  SubscriptionExpiredError,
} from '../../utils/errors/errors';
import {organizationsService} from '../../services';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {asyncLocalStorage} from '../async/asyncLocalStorage';

/**
 * Organization middleware when passing organization ID
 */
export const organizationMiddleware: RequestHandler = async (req, res, next, checkSubscription = true) => {
  if (!req.uid && !req.tokenSnapshot) {
    throw new ServerError('Must use an authMiddleware before organizationMiddleware');
  }

  // Take organization ID from request parameters or query
  const organizationId: string = (
    'organizationId' in req.params ? req.params.organizationId.toString() : req.query.organizationId
  ) as string;

  if (!organizationId) {
    asyncLocalStorage.disable();
    throw new MissingParamError('organization');
  }

  console.log('organizationId', organizationId);

  const snapshot = await organizationsService.organizationRef(organizationId).get();

  if (!snapshot.exists) {
    asyncLocalStorage.disable();
    throw new EntityNotFoundError('organization');
  }

  req.organizationSnapshot = snapshot;

  // Check if billing is active
  if (checkSubscription) {
    const billing = snapshot.get('billing') as OrganizationDocumentBilling;
    if (!SubscriptionsService.isActive(billing.status)) {
      asyncLocalStorage.disable();
      throw new SubscriptionExpiredError(billing.subscriptionId, organizationId, req.userSnapshot.get('email'));
    }
  }

  // Check API token organizationId matches the request organizationId
  if (req.tokenSnapshot) {
    const organizationRef: FirebaseFirestore.DocumentReference = req.tokenSnapshot.get('organization');
    if (organizationRef.id !== organizationId) {
      asyncLocalStorage.disable();
      throw new ForbiddenError('API access token does not belong to the organization');
    }
  } else if (req.uid) {
    const organizationUsers = req.organizationSnapshot.get('users') as Dictionary<UserRole>;
    if (!(req.uid in organizationUsers)) {
      const userIsAdmin = req.userSnapshot.get('isAdmin') || false;
      if (!userIsAdmin) {
        asyncLocalStorage.disable();
        throw new ForbiddenError(
          'You are not part of this organization, please check your access token or organization ID'
        );
      }
    }
  }

  next();
};

export const organizationMiddlewareNoSubscriptionCheck: RequestHandler = (req, res, next) =>
  (organizationMiddleware as any)(req, res, next, false);

/**
 * Organization middleware when passing organization ID
 */
export const permissionMiddleware = (action: RoleAction): RequestHandler => {
  return (req, res, next) => {
    if (!req.uid) {
      asyncLocalStorage.disable();
      res.status(500).send({message: 'Must use organizationMiddleware before permissionMiddleware'});
      return;
    }

    const userRole: UserRole = req.organizationSnapshot.get('users')[req.uid];
    const userIsAdmin = req.userSnapshot.get('isAdmin') || false;

    if (!Role.can(action, userRole) && !userIsAdmin) {
      asyncLocalStorage.disable();
      res.sendStatus(403);
      return;
    }

    next();
  };
};
