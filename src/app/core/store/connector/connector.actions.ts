export class GetConnectorSchema {
  static readonly type = '[Connector] Get Schema';

  constructor(public type: string) {
  }
}

export class GetConnectorSchemaInformation {
  static readonly type = '[Connector] Get Connector Schema Information';

  constructor(public type: string) {
  }
}
