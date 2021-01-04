import {BaseModel} from '../base/base.model';

export interface SheetModel extends BaseModel {
  id: string;
  platform: string;
  spreadsheetId: string;
  spreadsheetName: string;
  spreadsheetOwner: string; // Sheets-only (email)
  spreadsheetEditors: string; // Sheets-only (email CSV)
  refreshTriggerId: string;
  refreshSchedule: string;
  refreshScheduleParsed: string;
  refreshTimezone: string;
  refreshApiKey: string;
  organizations: Array<string>;
  connectors: Array<string>;
  users: Array<string>;
  ownerDisplayName: string;
  ownerPhotoURL: string;
  accessedAt: Date;
}
