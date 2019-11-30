export class FetchProviders {
  static readonly type = '[Providers] Fetch Providers Data';
}


export class AddProviderAccount {
  static readonly type = '[Providers] Add Account to Provider';

  constructor(public type: string, public organizationId: string) {
  }
}


export class RemoveProviderAccount {
  static readonly type = '[Providers] Remove Account from Provider';

  constructor(public accountId: string) {
  }
}
