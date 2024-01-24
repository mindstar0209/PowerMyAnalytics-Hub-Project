import {BaseModel} from '../base';
import {Connector} from './connector.interface';

export interface ConnectorModel extends BaseModel, Connector {
  logoPath: string;
  isError?: boolean;
  isUnavailable?: boolean;
  beta?: boolean;
}
