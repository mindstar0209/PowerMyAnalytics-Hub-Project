import {BaseModel} from '../base/base.model';

export interface SheetModel extends BaseModel {
  spreadsheetId: string;
  platform: string;
  refreshTriggerId: string;
  refreshSchedule: string;
  refreshTimezone: string;
  refreshApiKey: string;
  organizations: Array<string>;
  connectors: Array<string>;
  tokens: Array<string>;
}
