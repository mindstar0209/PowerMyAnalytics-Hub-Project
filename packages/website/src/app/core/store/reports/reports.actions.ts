import {Report, ReportDateRange} from '@pma/shared/types/reports';

export class StreamReportsData {
  static readonly type = '[Reports] Stream Reports';
}

export class AddReport {
  static readonly type = '[Reports] Add Report Defintion';

  constructor(public organizationId: string, public report: Report) {
  }
}

export class UpdateReport {
  static readonly type = '[Reports] Update Report Defintion';

  constructor(public id: string, public report: Report) {
  }
}

export class UpdateReportDateRange {
  static readonly type = '[Reports] Update Report Date Range';

  constructor(public id: string, public reportDateRange: ReportDateRange) {
  }
}

export class LogReportExecution {
  static readonly type = '[Reports] Log Report Execution';

  constructor(public id: string, public source: string, public executionId: string, public exportId: string, public message: string, public isError: boolean) {
  }
}

export class RemoveReport {
  static readonly type = '[Reports] Remove Report Defintion';

  constructor(public id: string) {
  }
}

// Report groups

export class StreamReportGroups {
  static readonly type = '[Reports] Stream Report Groups';
}

export class CreateReportGroup {
  static readonly type = '[Reports] Create Report Group';

  constructor(public organizationId: string, public groupName: string) {
  }
}

export class DeleteReportGroup {
  static readonly type = '[Reports] Delete Report Group';

  constructor(public groupId: string) {
  }
}

export class RenameReportGroup {
  static readonly type = '[Reports] Rename Report Group';

  constructor(public groupId: string, public groupName: string) {
  }
}

export class AssignReportGroup {
  static readonly type = '[Reports] Assign Report Group';

  constructor(public reportId: string, public groupId: string) {
  }
}

export class AssignReportGroupMultiple {
  static readonly type = '[Reports] Assign Report Group to Multiple';

  constructor(public reportIds: string[], public groupId: string) {
  }
}

// Report templates

export class StreamReportTemplates {
  static readonly type = '[Templates] Stream Report Templates';
}
