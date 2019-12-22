import {GoogleAnalyticsImport} from './import.interface';
import {BaseModel} from '../base';


export interface GoogleAnalyticsImportModel extends BaseModel, GoogleAnalyticsImport {
  id: string;
  account: string;
  organization: string;
}
