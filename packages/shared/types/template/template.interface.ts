export type TemplateDevice = 'mobile' | 'desktop';
export type TemplateMode = 'light' | 'dark';

export interface Template {
  id: string;
  status: 'active' | 'hidden';
  title: string;
  description: string;
  platform: 'dataStudio' | 'sheets' | 'sheetsDataStudio' | 'excel';

  categories: Array<string>;
  devices: Array<TemplateDevice>;
  modes: Array<TemplateMode>;
  connectors: Array<string>;
  isSingleConnector: boolean;
  url?: string;
  number?: number;

  // Data Studio template
  templateId?: string; // DEPRECATED, now url is used de-facto (by Chris)

  // Google Sheets template
  spreadsheetId?: string;
  sheetData?: string; // Data sheet name
  sheetsWork?: string[]; // Work sheet names
  icon?: string; // Addon menu icon
  tabs?: string[]; // Screenshot info: 'tabID,clipX,clipY'
  version?: number;
  screenshotNameOrderList?: string[]; // Screenshots name Order list
}

export interface TemplateDataExplorerReport {
  name: string;
  fields: string;
}

export interface TemplateDataExplorer {
  id: string;
  connector: string;
  templateName: string;
  templateReports: TemplateDataExplorerReport[];
}
