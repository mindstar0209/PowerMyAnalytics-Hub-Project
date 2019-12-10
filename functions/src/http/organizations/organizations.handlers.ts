import {check} from 'express-validator';
import {organizationMiddleware, permissionMiddleware} from '../middlewares/organization.middleware';
import {UserRole} from '../../../../shared/types/user';
import {RoleAction} from '../../utils/permission/role';
import {authMiddleware, jwtAuthMiddleware} from '../middlewares/auth.middleware';

export class OrganizationsHandlers {

  static invite = [
    check('email').exists().isEmail(),
    check('role').exists().isIn([UserRole.Editor, UserRole.Viewer]),
    authMiddleware,
    organizationMiddleware,
    permissionMiddleware(RoleAction.Invite)
  ];

  static list = [
    jwtAuthMiddleware
  ];

  static listAccounts = [
    jwtAuthMiddleware,
    organizationMiddleware
  ];
}
