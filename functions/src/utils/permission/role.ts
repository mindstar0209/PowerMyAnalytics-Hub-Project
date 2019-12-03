import {UserRole} from '../../../../shared/types/user';

export enum RoleAction {
  Invite = 'Invite Members',
  AddAccount = 'Add Account',
  ViewGAAccounts = 'View GA Accounts',
}

export class Role {

  /**
   * TODO docs
   */
  private static actions = {
    [RoleAction.Invite]: [UserRole.Owner, UserRole.Editor],
    [RoleAction.AddAccount]: [UserRole.Owner, UserRole.Editor],
    [RoleAction.ViewGAAccounts]: [UserRole.Owner, UserRole.Editor, UserRole.Viewer],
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
