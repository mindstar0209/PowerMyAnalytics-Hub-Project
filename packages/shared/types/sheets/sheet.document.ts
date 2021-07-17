import {BaseDocument} from '../base';
import {AdminDocumentReference} from '../document-reference';

export interface SheetDocument extends BaseDocument {
  platform: string;
  spreadsheetId: string;
  spreadsheetName: string;
  spreadsheetOwner: string; // Sheets-only (email)
  spreadsheetEditors: string; // Sheets-only (email CSV)
  refreshTriggerId: string;
  refreshSchedule: string;
  refreshTimezone: string;
  refreshApiKey: string;
  organizations: Array<AdminDocumentReference>;
  connectors: Array<AdminDocumentReference>;
  users: Array<AdminDocumentReference>;
  accessedAt: Date;
  status: 'active' | 'deleted' | 'hidden';
}
