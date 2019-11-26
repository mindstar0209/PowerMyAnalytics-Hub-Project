import { check } from 'express-validator';
import { organizationMiddleware } from '../middlewares/organization.middleware';
import {UserRole} from '../../../../shared/types/user';

export class OrganizationsHandlers {

  static invite = [
    check('email').exists().isEmail(),
    check('role').exists().isIn([UserRole.Editor, UserRole.Viewer]),
    organizationMiddleware,
  ]
}
