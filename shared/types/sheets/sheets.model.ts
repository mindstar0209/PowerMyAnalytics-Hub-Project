import {BaseModel} from '../base/base.model';

export interface SheetsModel extends BaseModel {
  spreadsheetId: string;
  platform: string;
  refreshTriggerId: string;
  refreshSchedule: string;
  organizations: Array<string>;
  connectors: Array<string>;
  tokens: Array<string>;
}
