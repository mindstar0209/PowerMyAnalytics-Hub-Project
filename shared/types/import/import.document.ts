import {BaseDocument} from '../base';
import {GoogleAnalyticsImport} from './import.interface';
import * as firebase from 'firebase/app';


export interface GoogleAnalyticsImportDocument extends BaseDocument, GoogleAnalyticsImport {
  account: firebase.firestore.DocumentReference;
  organization: firebase.firestore.DocumentReference;
}
