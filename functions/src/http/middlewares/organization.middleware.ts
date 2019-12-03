import {RequestHandler} from 'express';
import {Role, RoleAction} from '../../utils/permission/role';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {UserRole} from '../../../../shared/types/user';

/**
 * Organization middleware when passing organization ID
 */
export const organizationMiddleware: RequestHandler = async (req, res, next) => {

  // Take organization ID from request parameters or query
  const organizationId: string = 'organizationId' in req.params ? req.params.organizationId.toString() : req.query.organizationId;

  if (!organizationId) {
    res.status(400).send({entity: 'organization'});
    return;
  }

  const snapshot = await OrganizationsService.organizationRef(organizationId).get();

  if (!snapshot.exists) {
    res.status(404).send({entity: 'organization'});
    return;
  }

  req.organizationSnapshot = snapshot;

  next();
};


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

    if (!Role.can(action, userRole)) {
      res.sendStatus(403);
      return;
    }

    next();
  };
};
