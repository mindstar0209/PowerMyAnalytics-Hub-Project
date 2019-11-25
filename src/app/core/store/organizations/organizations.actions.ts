import { OrganizationsStateModel } from '@store/organizations/organizations.state';
import { UserRole } from '../../../../../shared/interfaces/user.interface';

export class StreamOrganizations {
  static readonly type = '[Organizations] Stream Organizations Data';
}

export class PatchStreamedOrganizations {
  static readonly type = '[Organizations] Patch Streamed';
  constructor(public payload: Partial<OrganizationsStateModel>) {}
}

export class SelectOrganization {
  static readonly type = '[Organizations] Select Organization';
  static readonly eventParams = ['selectedId'];
  constructor(public selectedId: string) {}
}

export class SetOrganizationName {
  static readonly type = '[Organizations] Set Name';
  static readonly eventParams = ['name'];
  constructor(public name: string) {}
}

export class InviteOrganizationMember {
  static readonly type = '[Organizations] Invite Member';
  static readonly eventParams = ['email'];
  constructor(public email: string, public role: UserRole) {}
}

export class RemoveOrganizationMember {
  static readonly type = '[Organizations] Remove Member';
  static readonly eventParams = ['emailAddress'];
  constructor(public emailAddress: string) {}
}

export class SearchOrganizationMember {
  static readonly type = '[Organizations] Search Member';
  static readonly eventParams = ['query'];
  constructor(public query: string) {}
}
