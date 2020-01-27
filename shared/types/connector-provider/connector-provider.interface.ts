import {OAUTH_TYPES} from '../../interfaces/oauth';

export type ProviderType = string;

export interface ConnectorProvider {
  type: ProviderType;
  title: string;
  color: { base: string, contrast: string, text?: string };
  logoName: string;
  oAuthType: OAUTH_TYPES;
  connectors: string[];
}
