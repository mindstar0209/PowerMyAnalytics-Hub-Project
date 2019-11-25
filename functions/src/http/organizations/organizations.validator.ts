import { check } from 'express-validator';
import { UserRole } from '../../../../shared/interfaces/user.interface';
import { organizationMiddleware } from '../middlewares/organization.middleware';

export class OrganizationsValidations {

  static invite = [
    check('email').exists().isEmail(),
    check('role').exists().isIn([UserRole.Editor, UserRole.Viewer]),
    organizationMiddleware,
  ]
}
