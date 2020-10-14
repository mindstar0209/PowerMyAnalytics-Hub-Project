import {BaseModel} from '../base/base.model';

export interface SheetModel extends BaseModel {
  id: string;
  spreadsheetId: string;
  platform: string;
  refreshTriggerId: string;
  refreshSchedule: string;
  refreshScheduleParsed: string;
  refreshTimezone: string;
  refreshApiKey: string;
  organizations: Array<string>;
  connectors: Array<string>;
  users: Array<string>;
  owner: string;
}
