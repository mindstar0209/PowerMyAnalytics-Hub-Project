import {OAUTH_TYPES} from '../../interfaces/oauth';
import {ConnectorColor} from '../../interfaces/connector-color';

export type ProviderType = string;

export interface ConnectorProvider {
  type: ProviderType;
  title: string;
  color: ConnectorColor;
  logoName: string;
  oAuthType: OAUTH_TYPES;
  connectors: string[];
}
