import { RequestHandler } from 'express';
import { UserPermission } from '../../../../shared/interfaces/user.interface';
import { admin } from '../../../firebase';
import { Permission, PermissionAction } from '../../utils/permission/permission';

/**
 * Organization middleware when passing organization ID
 */
export const organizationMiddleware: RequestHandler = async (req, res, next) => {
  if (!req.query.organizationId) {
    next();
  }

  if (typeof req.query.organizationId !== 'string') {
    res.sendStatus(400).send({message: 'Invalid Organization ID'});
  }

  const snapshot = await admin.firestore()
    .collection('organizations')
    .doc(req.query.organizationId)
    .get();

  if (!snapshot.exists) {
    res.sendStatus(404).send({entity: 'organization'});
  }

  const userPermission: UserPermission = snapshot.get('users')[req.authId.uid];

  if (!Permission.can(PermissionAction.Invite, userPermission)) {
    res.sendStatus(403);
  }

  req.organizationSnapshot = snapshot;

  next();
};
