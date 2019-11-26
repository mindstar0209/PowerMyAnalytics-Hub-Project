import {RequestHandler} from 'express';
import {UserRole} from '../../../../shared/interfaces/user.interface';
import {Role, RoleAction} from '../../utils/permission/role';
import {OrganizationsService} from '../../services/organizations/organizations.service';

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

  const userRole: UserRole = snapshot.get('users')[req.authId.uid];

  if (!Role.can(RoleAction.Invite, userRole)) {
    res.sendStatus(403);
    return;
  }

  req.organizationSnapshot = snapshot;

  next();
};
