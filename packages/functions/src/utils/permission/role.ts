import {UserRole} from '../../../../shared/types/user';

// eslint-disable-next-line no-shadow
export enum RoleAction {
  Invite = 'Invite Members',
  AddAccount = 'Add Account',
  ViewGAAccounts = 'View GA Accounts',
}

export class Role {

  private static actions = {
    [RoleAction.Invite]: [UserRole.Owner, UserRole.Editor],
    [RoleAction.AddAccount]: [UserRole.Owner, UserRole.Editor],
    [RoleAction.ViewGAAccounts]: [UserRole.Owner, UserRole.Editor, UserRole.Viewer],
  };

  static can(action: RoleAction, permission: UserRole) {
    return this.actions[action].includes(permission);
  }

}
