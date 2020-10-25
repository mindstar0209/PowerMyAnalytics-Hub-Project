import * as admin from 'firebase-admin';
import {BaseDocument} from '../base';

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
  organizations: Array<admin.firestore.DocumentReference>;
  connectors: Array<admin.firestore.DocumentReference>;
  users: Array<admin.firestore.DocumentReference>;
  accessedAt: Date;
}
