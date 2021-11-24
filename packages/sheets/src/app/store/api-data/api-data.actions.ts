export class GetConnectorsAction {
  public static readonly type = '[API Data] Get Connectors List';

  constructor() {
  }
}

export class GetOrganizationsAction {
  public static readonly type = '[API Data] Get Organizations';

  constructor(public connector: string) {
  }
}

export class GetOrganizationAccountsAction {
  public static readonly type = '[API Data] Get Organization Accounts';

  constructor(public organizationId: string, public connector: string) {
  }
}

export class GetConfigAction {
  public static readonly type = '[API Data] Get Config';

  constructor(public connector: string, public connectorApiType: string, public organizationId: string, public accountId: string) {
  }
}

export class GetSchemaAction {
  public static readonly type = '[API Data] Get Schema';

  constructor(public connector: string, public connectorApiType: string, public organizationId: string, public accountId: string, public config: any) {
  }
}

export class ClearDataAction {
  public static readonly type = '[API Data] Clear Data';

  constructor() {
  }
}

export class Login {
  public static readonly type = '[API Data] Login';

  constructor() {
  }
}

export class Logout {
  public static readonly type = '[API Data] Logout';

  constructor() {
  }
}
