export type TemplateDevice = 'mobile' | 'desktop';
export type TemplateMode = 'light' | 'dark';

export interface Template {
  status: 'active' | 'hidden';
  title: string;
  description: string;
  platform: 'dataStudio' | 'sheets' | 'sheetsDataStudio' | 'excel';
  category: 'shopping' | 'advertising' | 'social';
  devices: Array<TemplateDevice>;
  modes: Array<TemplateMode>;
  connectors: Array<string>;
  isSingleConnector: boolean;

  // Data Studio template
  templateId?: string;

  // Google Sheets template
  spreadsheetId?: string;
  sheetData?: string; // Data sheet name
  sheetsWork?: string[]; // Work sheet names
  icon?: string; // Addon menu icon
  tabs?: string[]; // Screenshot info: 'tabID,clipX,clipY'
  version?: number;
}
