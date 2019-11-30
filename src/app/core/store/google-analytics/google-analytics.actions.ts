export class StreamGoogleAccounts {
  static readonly type = '[Google Analytics] Stream Google Accounts Data';
}

export class InitializeGAImport {
  static readonly type = '[Google Analytics] Initialize Import';

  constructor(public importId: string) {
  }
}

export class InitializeGAImportConnector {
  static readonly type = '[Google Analytics] Initialize Import Connector';

  constructor(public type: string) {
  }
}
