import {BaseModel} from '../base';
import {ProviderAccount} from './account.interface';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface ProviderAccountClientDocument extends BaseModel, ProviderAccount {
  token: any;
  organizations: any;
  usage?: Dictionary;
}
