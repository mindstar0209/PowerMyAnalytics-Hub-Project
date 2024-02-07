import {BaseModel} from '../base';
import {ConnectorProvider} from './connector-provider.interface';

export interface ConnectorProviderModel extends BaseModel, ConnectorProvider {
  id: string;
  logoPath: string;
  actions: Array<{value: NotificationAction; primary?: boolean}>;
  isError?: boolean;
  isUnavailable?: boolean;
  beta?: boolean;
}
