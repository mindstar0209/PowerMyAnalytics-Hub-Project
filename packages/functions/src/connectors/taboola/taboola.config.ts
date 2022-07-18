import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';
import {TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {TaboolaType} from './taboola.connector';

export interface TaboolaAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const taboolaAuthenticationConfig: TaboolaAuthenticationConfig = {
  tokenHost: 'https://backstage.taboola.com',
  tokenPath: '/backstage/oauth/token',
  apiUrl: 'https://backstage.taboola.com/backstage/api/1.0',
};

export const taboolaBreakdowns: TypedDictionary<TaboolaType, string> = {
  summary_countries: 'country_breakdown',
  summary_sites: 'site_breakdown',
  summary_platforms: 'platform_breakdown',
  summary_audience: 'user_segment_breakdown',
};
