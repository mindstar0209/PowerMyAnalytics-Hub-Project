import { BaseModel } from '../base';
import {ProviderAccount} from './account.interface';

export interface ProviderAccountClientDocument extends BaseModel, ProviderAccount {
  token: any;
  organizations: any;
}
