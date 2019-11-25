import {RequestHandler} from 'express';
import {UserRole} from '../../../../shared/interfaces/user.interface';
import {admin} from '../../../firebase';
import {Role, RoleAction} from '../../utils/permission/role';

/**
 * Organization middleware when passing organization ID
 */
export const organizationMiddleware: RequestHandler = async (req, res, next) => {
  const organizationId: string = req.params.organizationId.toString();

  const snapshot = await admin.firestore()
    .collection('organizations')
    .doc(organizationId)
    .get();

  if (!snapshot.exists) {
    res.status(404).send({entity: 'organization'});
  }

  const userRole: UserRole = snapshot.get('users')[req.authId.uid];

  if (!Role.can(RoleAction.Invite, userRole)) {
    res.sendStatus(403);
  }

  req.organizationSnapshot = snapshot;

  next();
};
