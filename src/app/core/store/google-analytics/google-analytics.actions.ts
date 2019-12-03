export class StreamGoogleAccounts {
  static readonly type = '[Google Analytics] Stream Google Accounts Data';
}

export class InitializeGAImport {
  static readonly type = '[Google Analytics] Initialize Import';

  constructor(public importId: string) {
  }
}

export class InitializeGAImportConnectorConfig {
  static readonly type = '[Google Analytics] Initialize Import Connector';

  constructor(public type: string) {
  }
}

export class FetchGAAccounts {
  static readonly type = '[Google Analytics] Fetch Google Analytics Accounts';

  constructor(public accountId: string) {
  }
}
