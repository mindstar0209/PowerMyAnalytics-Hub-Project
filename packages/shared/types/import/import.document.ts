import {BaseDocument} from '../base';
import {GoogleAnalyticsImport} from './import.interface';
import {AdminDocumentReference} from '../document-reference';

export interface GoogleAnalyticsImportDocument extends BaseDocument, GoogleAnalyticsImport {
    account: AdminDocumentReference;
    organization: AdminDocumentReference;
}
