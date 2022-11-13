import {check} from 'express-validator';
import {organizationMiddleware, organizationMiddlewareNoSubscriptionCheck, permissionMiddleware} from '../middlewares/organization.middleware';
import {accountMiddleware} from '../middlewares/account.middleware';
import {adminMiddleware} from '../middlewares/admin.middleware';
import {UserRole} from '../../../../shared/types/user';
import {RoleAction} from '../../utils/permission/role';

export class OrganizationsHandlers {

  static invite = [
    check('email').exists().isEmail(),
    check('role').exists().isIn([UserRole.Editor, UserRole.Viewer]),
    organizationMiddleware,
    permissionMiddleware(RoleAction.Invite)
  ];

  static inviteIsGoole = [
    check('email').exists(),
    organizationMiddleware,
  ];

  static listAccounts = [
    organizationMiddleware
  ];

  static manageBilling = [
    organizationMiddlewareNoSubscriptionCheck
  ];

  static updateSQLDetails = [
    check('host').exists(),
    check('database').exists(),
    check('user').exists(),
    check('password').exists(),
    organizationMiddleware
  ];

  static accountJobs = [
    check('key').exists(),
    check('accountId').exists(),
    organizationMiddleware,
    accountMiddleware
  ];

  static accountScopes = [
    check('accountId').exists(),
    organizationMiddleware,
    accountMiddleware
  ];

  static organizationStats = [
    organizationMiddleware
  ];

  static updateUsage = [
    organizationMiddleware,
    accountMiddleware
  ];

  static removeUsage = [
    organizationMiddleware
  ];

  static getInvoices = [
    organizationMiddlewareNoSubscriptionCheck
  ];

  static getZohoActivities = [
    organizationMiddlewareNoSubscriptionCheck
  ];

  static getZohoRequests = [
    organizationMiddlewareNoSubscriptionCheck
  ];

  static organizationLookup = [
    adminMiddleware
  ];

  static historicUsage = [
    adminMiddleware,
    organizationMiddleware
  ];
}
