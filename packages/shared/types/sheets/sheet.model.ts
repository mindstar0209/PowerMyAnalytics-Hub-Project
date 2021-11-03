import {BaseModel} from '../base';
import {Sheet} from './sheet.interface';

export interface SheetModel extends BaseModel, Sheet {
  id: string;
  organizations: Array<string>;
  connectors: Array<string>;
  users: Array<string>;
  accessedAt?: Date;
  refreshScheduleParsed: string;
}
