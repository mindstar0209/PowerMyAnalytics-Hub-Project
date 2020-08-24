import {BaseDocument} from '../base';
import {GoogleAnalyticsImport} from './import.interface';
import * as admin from 'firebase-admin';


export interface GoogleAnalyticsImportDocument extends BaseDocument, GoogleAnalyticsImport {
  id?: string;
  account: admin.firestore.DocumentReference;
  organization: admin.firestore.DocumentReference;
}
