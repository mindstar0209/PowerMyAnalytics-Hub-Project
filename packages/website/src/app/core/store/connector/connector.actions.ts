export class GetConnectorSchema {
  static readonly type = '[Connector] Get Schema';

  constructor(public type: string) {}
}

export class GetConnectorSchemaInformation {
  static readonly type = '[Connector] Get Connector Schema Information';

  constructor(public type: string) {}
}

export class GetConnectorSchemaCompetitor {
  static readonly type = '[Connector] Get Connector Schema For Competitor';

  constructor(public type: string, public competitor: string) {}
}

export class UpdateSchemaField {
  static readonly type = '[Connector] Update Schema Field';

  constructor(public type: string, public lang: string, public field: string, public key: string, public value: any) {}
}

export class RemoveSchemaField {
  static readonly type = '[Connector] Remove Schema Field';

  constructor(public type: string, public lang: string, public field: string, public key: string) {}
}
