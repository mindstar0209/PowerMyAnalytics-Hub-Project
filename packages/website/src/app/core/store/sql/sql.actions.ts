
export class InitializeConnectorConfig {
  static readonly type = '[Sql] Initialize Connector Config';

  constructor() {
  }
}

export class GetConnectorConfig {
  static readonly type = '[Sql] Get Connector Config';

  constructor(public connectorType: string, public accountId: string, public organizationId: string) {
  }
}
