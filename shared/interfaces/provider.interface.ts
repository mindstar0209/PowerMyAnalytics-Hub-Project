import {OAUTH_TYPES} from './oauth';

export interface Provider {
  type: string;
  title: string;
  color: { base: string, contrast: string };
  oAuthType: OAUTH_TYPES,
  connectors: string[];
}

