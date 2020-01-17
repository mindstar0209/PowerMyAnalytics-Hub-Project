import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface LinkedInAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://www.linkedin.com/developers/apps/42048444/auth
export const linkedinAuthenticationConfig: LinkedInAuthenticationConfig = {
  clientId: '78v2htnlvni36f',
  clientSecret: '8BiaUtfb6CEOCRlh',
  tokenHost: 'https://www.linkedin.com/oauth/v2/',
  tokenPath: 'accessToken',
  authorizationPath: 'authorization',
  authScope: [
    'r_basicprofile',
    'r_emailaddress',
    'rw_organization_admin',
    'r_organization_social',
    'r_ads',
    'r_ads_reporting'
  ],
  apiUrl: 'https://api.linkedin.com'
};

// LinkedIn Ads
export const LinkedInAdsCampaignType = ['TEXT_AD', 'SPONSORED_UPDATES', 'SPONSORED_INMAILS', 'DYNAMIC'];
export const LinkedInAdsCompanySizeMap: Dictionary<string> = {
  SIZE_1: '1',
  SIZE_2_TO_10: '2-10',
  SIZE_11_TO_50: '11-50',
  SIZE_51_TO_200: '51-200',
  SIZE_201_TO_500: '201-500',
  SIZE_501_TO_1000: '501-1,000',
  SIZE_1001_TO_5000: '1,001-5,000',
  SIZE_5001_TO_10000: '5,001-10,000',
  SIZE_10001_OR_MORE: '10,001+'
};

// LinkedIn Companies
export const LinkedInCompaniesVideoMetrics = ['VIDEO_VIEW', 'VIEWER', 'TIME_WATCHED', 'TIME_WATCHED_FOR_VIDEO_VIEWS'];
export const LinkedInCompaniesFollower: Dictionary<{ name: string, map: string }> = {
  followerCountsByAssociationType: {name: 'associationType', map: 'associationType'},
  followerCountsByRegion: {name: 'region', map: 'regions'},
  followerCountsBySeniority: {name: 'seniority', map: 'seniorities'},
  followerCountsByIndustry: {name: 'industry', map: 'industries'},
  followerCountsByStaffCountRange: {name: 'staffCountRange', map: 'staffCountRange'},
  followerCountsByFunction: {name: 'function', map: 'functions'},
  followerCountsByCountry: {name: 'country', map: 'countries'}
};
export const LinkedInCompaniesPage: Dictionary<{ name: string, map: string }> = {
  pageStatisticsByRegion: {name: 'region', map: 'regions'},
  pageStatisticsBySeniority: {name: 'seniority', map: 'seniorities'},
  pageStatisticsByIndustry: {name: 'industry', map: 'industries'},
  pageStatisticsByStaffCountRange: {name: 'staffCountRange', map: 'staffCountRange'},
  pageStatisticsByFunction: {name: 'function', map: 'functions'},
  pageStatisticsByCountry: {name: 'country', map: 'countries'},
  totalPageStatistics: {name: 'total', map: 'total'}
};
