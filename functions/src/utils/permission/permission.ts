import { UserPermission } from '../../../../shared/interfaces/user.interface';

export enum PermissionAction {
  Invite = 'invite'
}

export class Permission {

  /**
   * TODO docs
   */
  private static actions = {
    [PermissionAction.Invite]: [UserPermission.Owner, UserPermission.Editor]
  };

  /**
   * TODO docs
   * @param action
   * @param permission
   */
  static can(action: PermissionAction, permission: UserPermission) {
    return this.actions[action].includes(permission);
  };

}
