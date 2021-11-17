import {APIDataModel} from '../api-data/api-data.state';

export class GetTemplateInfo {
    public static readonly type = '[TemplateReports] Set GetTemplateInfo';
  
    constructor() {
    }
}

// Template flow

export class SetTemplateClear {
    public static readonly type = '[TemplateReports] Set TemplateClear';
  
    constructor() {
    }
}

export class SetTemplateDeleteExisting {
    public static readonly type = '[TemplateReports] Set TemplateDeleteExisting';
  
    constructor(public templateId: string) {
    }
}

export class SetTemplateStarted {
    public static readonly type = '[TemplateReports] Set TemplateStarted';
  
    constructor(public templateId: string, public templateAction: string) {
    }
}

export class SetTemplateEditing {
    public static readonly type = '[TemplateReports] Set TemplateEditing';
  
    constructor(public isEditingToggle: boolean) {
    }
}

export class SetTemplateNextConnector {
    public static readonly type = '[TemplateReports] Set TemplateNextConnector ';

    constructor() {
    }
}

// Template setters

export class SetTemplateConnectorsAction {
  public static readonly type = '[TemplateReports] Set TemplateConnectors';

  constructor(public connectors: string[]) {
  }
}

export class SetTemplateReports {
    public static readonly type = '[TemplateReports] Set TemplateReports';
  
    constructor() {
    }
}

export class AddTemplateReports {
    public static readonly type = '[TemplateReports] Add TemplateReports';
  
    constructor() {
    }
}

export class SetTemplateCompletedDateRange {
    public static readonly type = '[TemplateReports] Set TemplateCompletedDateRange';
  
    constructor() {
    }
}

export class SetTemplateCompletedFilters {
    public static readonly type = '[TemplateReports] Set TemplateCompletedFilters';
  
    constructor() {
    }
}

export class SetTemplateApiDataAccountAction {
    public static readonly type = '[TemplateReports] Set TemplateReportApiDataAccount';
  
    constructor(public apiDataAccount: any[]) {
    }
}

export class SetTemplateApiDataConfigAction {
    public static readonly type = '[TemplateReports] Set TemplateReportApiDataConfig';
  
    constructor(public apiDataConfig: any[]) {
    }
}

export class SetTemplateSkipConnector {
    public static readonly type = '[TemplateReports] Set TemplateReportSkip';
  
    constructor() {
    }
}

