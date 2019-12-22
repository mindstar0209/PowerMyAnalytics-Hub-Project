import {BaseDocument} from '../base';
import {GoogleAnalyticsImport} from './import.interface';
import {admin} from '../../../functions/firebase';


export interface GoogleAnalyticsImportDocument extends BaseDocument, GoogleAnalyticsImport {
  account: admin.firestore.DocumentReference;
  organization: admin.firestore.DocumentReference;
}
