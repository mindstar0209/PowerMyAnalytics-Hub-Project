import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {CampaignMonitorType} from './campaignmonitor.connector';

export interface CampaignMonitorAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// only 1 redirectUri per app - production
// https://powermyanalytics.createsend.com/admin/applications#/OAuthApp/f447449adfbf52e982e4fd54a7f31690
export const campaignMonitorAuthenticationConfig: CampaignMonitorAuthenticationConfig = {
  clientId: '119459',
  clientSecret: 'tLC1f303Js67z4n7Z9A2QK0GpYZ5LQpdp50E8022235Yrt7lVz7F8x263l71K4LsLbL5y03026KU7Ki4',
  tokenHost: 'https://api.createsend.com/',
  tokenPath: 'oauth/token',
  authorizationPath: 'oauth',
  authScope: 'ViewReports,ViewSubscribersInReports,ViewTransactional,ManageLists,AdministerAccount,automation',
  apiUrl: 'https://api.createsend.com/api/v3.2/',
};

export const CampaignMonitorDimensionsReports: CampaignMonitorType[] = [
  'lists_dimensions',
  'campaigns_dimensions',
  'automations_dimensions',
]; // , 'segments_dimensions' removed because of quota issue
