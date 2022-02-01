import {ReportTab} from '../report/report.state';
import {APIDataModel} from '../api-data/api-data.state';

export class SetActiveTab {
  public static readonly type = '[Reports] Set Active Tab';

  constructor(public tab: ReportTab) {
  }
}

export class SetConnectorAction {
  public static readonly type = '[Reports] Set Connector';

  constructor(public connector: any) {
  }
}

export class SetOrganizationAction {
  public static readonly type = '[Reports] Set Organization';

  constructor(public organizationId: string) {
  }
}

export class SetAccountAction {
  public static readonly type = '[Reports] Set Account';

  constructor(public accountId: string) {
  }
}

export class SetDateRangeAction {
  public static readonly type = '[Reports] Set Date Range';

  constructor(public startDate: Date, public endDate: Date, public isIncludeToday: boolean, public predefinedRangeName: string) {
  }
}

export class SetConfigAction {
  public static readonly type = '[Reports] Set Config';

  constructor(public config: any) {
  }
}

export class SetReportEditMessage {
  public static readonly type = '[Reports] Set Report Edit Message';

  constructor(public message: string) {
  }
}

export class SetReportSkipped {
  public static readonly type = '[Reports] Set SetReportSkipped';

  constructor(public isCompletedConfig: boolean) {
  }
}

export class SetFieldsAction {
  public static readonly type = '[Reports] Set Fields';

  constructor(public fields: string[]) {
  }
}

export class SetFieldNames {
  public static readonly type = '[Reports] Set Field Names';

  constructor(public fieldNames: string[]) {
  }
}

export class SetFiltersAction {
  public static readonly type = '[Reports] Set Filters';

  constructor(public filters: any) {
  }
}

export class SetOptionsAction {
  public static readonly type = '[Reports] Set Options';

  constructor(
    public limit: number, public orderBy: string, public descending: boolean,
    public showHeader: boolean, public showHeaderColumns: boolean, public showAllTimeValues: boolean,
    public showNoData: boolean, public showGridLines: boolean, public showReadableDates: boolean) {
  }
}

export class ClearSubTitlesAction {
  public static readonly type = '[Reports] Clear SubTitles';

  constructor() {
  }
}

export class ClearReportAction {
  public static readonly type = '[Reports] Clear Report';

  constructor() {
  }
}

export class CreateReportAction {
  public static readonly type = '[Reports] Create Report';

  constructor(public name: string, public apiData: APIDataModel) {
  }
}

export class UpdateReportAction {
  public static readonly type = '[Reports] Update Report';

  constructor(public sheet: string, public cell: string, public id: string, public name: string, public apiData: APIDataModel) {
  }
}

export class TestReportAction {
  public static readonly type = '[Reports] Test Report';

  constructor() {
  }
}
