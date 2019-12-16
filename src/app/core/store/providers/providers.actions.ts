export class FetchProviders {
  static readonly type = '[Providers] Fetch Providers Data';
}


export class AddProviderAccount {
  static readonly type = '[Providers] Add Account to Provider';

  constructor(public type: string, public organizationId: string) {
  }
}

export class AddProviderCredentialsAccount {
  static readonly type = '[Providers] Add Account to Provider by Client Credentials';

  constructor(public type: string, public organizationId: string, public formValue: any) {
  }
}


export class RemoveProviderAccount {
  static readonly type = '[Providers] Remove Account from Provider';

  constructor(public accountId: string) {
  }
}


export class FetchProviderCredentialsFields {
  static readonly type = '[Providers] Fetch Provider Credentials Fields';

  constructor(public type: string) {
  }
}
