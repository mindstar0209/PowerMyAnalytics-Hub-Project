import {GoogleAnalyticsImport} from './import.interface';
import {BaseModel} from '../base';


export interface GoogleAnalyticsImportModel extends BaseModel, GoogleAnalyticsImport {
  account: string;
  organization: string;
}
