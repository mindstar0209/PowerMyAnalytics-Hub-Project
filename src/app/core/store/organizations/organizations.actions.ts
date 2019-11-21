import { OrganizationsStateModel } from '@store/organizations/organizations.state';

export namespace Organizations {

  export class Sync {
    static readonly type = '[Organizations] Sync Organizations Data';
  }

  export class PatchState {
    static readonly type = '[Organizations] Patch State';
    constructor(public payload: Partial<OrganizationsStateModel>) {}
  }

  export class Select {
    static readonly type = '[Organizations] Select Organization';
    static readonly eventParams = ['selectedId'];
    constructor(public selectedId: string) {}
  }

  export class SetName {
    static readonly type = '[Organizations] Set Name';
    static readonly eventParams = ['name'];
    constructor(public name: string) {
    }
  }

  export class AddMember {
    static readonly type = '[Organizations] Add Member';
    static readonly eventParams = ['emailAddress'];
    constructor(public emailAddress: string) {}
  }

  export class RemoveMember {
    static readonly type = '[Organizations] Remove Member';
    static readonly eventParams = ['emailAddress'];
    constructor(public emailAddress: string) {}
  }

  export class SearchMember {
    static readonly type = '[Organizations] Search Member';
    static readonly eventParams = ['query'];
    constructor(public query: string) {}
  }

}
