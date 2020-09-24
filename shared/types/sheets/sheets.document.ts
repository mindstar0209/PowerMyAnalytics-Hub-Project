import * as admin from 'firebase-admin';
import {BaseDocument} from '../base';

export interface SheetsDocument extends BaseDocument {
  spreadsheetId: string;
  platform: string;
  refreshTriggerId: string;
  refreshSchedule: string;
  organizations: Array<admin.firestore.DocumentReference>;
  connectors: Array<admin.firestore.DocumentReference>;
  tokens: Array<admin.firestore.DocumentReference>;
}
