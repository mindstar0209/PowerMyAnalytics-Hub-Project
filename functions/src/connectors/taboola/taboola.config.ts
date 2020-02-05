import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface TaboolaAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const taboolaAuthenticationConfig: TaboolaAuthenticationConfig = {
  tokenHost: 'https://backstage.taboola.com',
  tokenPath: '/backstage/oauth/token',
  apiUrl: 'https://backstage.taboola.com/backstage/api/1.0'
};

export const taboolaBreakdowns: Dictionary<string> = {
  countries: 'country_breakdown',
  sites: 'site_breakdown',
  platforms: 'platform_breakdown'
};
