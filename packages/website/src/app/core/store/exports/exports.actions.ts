import {Export, ExportModel, ExportStatus} from '@pma/shared/types/exports';

export class StreamExports {
  static readonly type = '[Exports] Stream Exports';
}

export class InitializeDestinationConfig {
  static readonly type = '[Sql] Initialize Destination Config';

  constructor() {
  }
}

export class GetDestinationConfig {
  static readonly type = '[Exports] Get Export Destination Config';

  constructor(public type: string, public organizationId: string, public accountId: string) {
  }
}

export class AddExport {
  static readonly type = '[Exports] Add Export';

  constructor(public organizationId: string, public theExport: Partial<ExportModel>) {
  }
}

export class UpdateExport {
  static readonly type = '[Exports] Update Export Destination';

  constructor(public id: string, public theExport: Partial<ExportModel>) {
  }
}

export class UpdateExportStatus {
  static readonly type = '[Exports] Update Export Status';

  constructor(public id: string, public status: ExportStatus) {
  }
}

export class UpdateExportReportsDeleted {
  static readonly type = '[Exports] Update Export Reports Deleted';

  constructor(public exportIds: string[], public isDeleteExports: boolean, public reportOrGroup: string, public name: string) {
  }
}

export class RemoveExport {
  static readonly type = '[Exports] Remove Export';

  constructor(public id: string) {
  }
}

export class RunExportTask {
  static readonly type = '[Exports] Run Export Task';

  constructor(public id: string) {
  }
}
