import {UserRole} from '../../../../shared/interfaces/user.interface';

export enum RoleAction {
  Invite = 'invite'
}

export class Role {

  /**
   * TODO docs
   */
  private static actions = {
    [RoleAction.Invite]: [UserRole.Owner, UserRole.Editor]
  };

  /**
   * TODO docs
   * @param action
   * @param permission
   */
  static can(action: RoleAction, permission: UserRole) {
    return this.actions[action].includes(permission);
  };

}
