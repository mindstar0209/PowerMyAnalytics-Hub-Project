import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface AdRollAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
  graphQLUrl: string;
}

// new app (only 1 redirectUri per app - production)
// https://developers.nextroll.com/my-apps under morgan.jones@powermyanalytics.com login
export const adrollAuthenticationConfig: AdRollAuthenticationConfig = {
  clientId: 'HdXmiY8Ata0JVF2YGAjuL731KqpHv6E0',
  clientSecret: '542dE2isGUwRCd5b',
  tokenHost: 'https://services.adroll.com/auth/',
  tokenPath: 'token',
  authorizationPath: 'authorize',
  authScope: 'all',
  apiUrl: 'https://services.adroll.com/api/v1/',
  graphQLUrl: 'https://services.adroll.com/reporting/api/v1/query',
};

export const adrollFields = {
  advertisables: ['eid', 'name'],
  campaigns: ['eid', 'name'],
  adgroups: ['eid', 'name'],
  ads: ['eid', 'name', 'destinationURL'],
  domain: ['domain'],
};

export const adrollMetrics = [
  'date',
  'impressions',
  'clicks',
  'cost',
  'conversions',
  'clickThroughs',
  'viewThroughs',
  'revenue',
  'clickRevenue',
  'viewRevenue',
  'ctr',
  'cpc',
  'cpm',
  'cpa',
  'clickCPA',
  'viewCPA',
  'averageOrderValue',
  'ctcRate',
  'vtcRate',
  'roas',
  'clickROAS',
  'viewROAS',
  'influencedThroughs',
  'influencedRevenue',
  'newVisitors',
  'engagedVisitors',
  'bouncedVisitors',
  'nonBouncedVisitors',
  'newVisitorCost',
  'engagedVisitorCost',
  'bounceRate',
  'sends',
  'openRate',
  'videoImpressions',
  'videoViews',
  'videoTwentyFivePercent',
  'videoFiftyPercent',
  'videoSeventyFivePercent',
  'videoHundredPercent',
  'videoCompletionRate',
];
export const adrollRequiredFields = ['date'];

export const adrollDomainMetrics = ['impressions', 'clicks', 'spend:cost', 'cpm', 'ctr'];
export const adrollDomainRequiredFields = ['spend:cost'];
