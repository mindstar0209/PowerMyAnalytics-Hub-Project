import {OAUTH_TYPES} from './oauth';

export type ProviderType = string;

export interface Provider {
  type: ProviderType;
  title: string;
  color: { base: string, contrast: string };
  oAuthType: OAUTH_TYPES,
  connectors: string[];
}

