import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {LinkedInAdsType} from './linkedin.ads.connector';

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
    'r_organization_social_feed',
    'r_ads',
    'r_ads_reporting',
  ],
  apiUrl: 'https://api.linkedin.com',
};

// fix version #4273
export const LinkedInApiVersionHeaders = {
  'Linkedin-Version': '202401',
};

// Ads: used for reports: campaign, company  added to fix#4266 IMPORTANT: newer api versions does not support projection from version 202305 and above
// Companies: period page report - The 202311 version does not provide all of the breakdowns data (industry).
export const LinkedInApiVersionHeadersLatestSupported = {
  'Linkedin-Version': '202304',
};

export const LinkedInApiProtocolVersionHeaders = {
  'X-Restli-Protocol-Version': '2.0.0',
};

// LinkedIn Ads
// Preserve legacy fields names -> API new names
export const linkedInAdsFieldsLegacyToAPI: Dictionary<string> = {
  approximateUniqueImpressions: 'approximateMemberReach',
};

export const LinkedInAdsMetrics = [
  'actionClicks',
  'adUnitClicks',
  'clicks',
  'approximateUniqueImpressions',
  'commentLikes',
  'comments',
  'companyPageClicks',
  'costInLocalCurrency',
  'documentCompletions',
  'documentFirstQuartileCompletions',
  'documentMidpointCompletions',
  'documentThirdQuartileCompletions',
  'downloadClicks',
  'externalWebsiteConversions',
  'externalWebsitePostClickConversions',
  'externalWebsitePostViewConversions',
  'follows',
  'fullScreenPlays',
  'impressions',
  'jobApplications',
  'jobApplyClicks',
  'landingPageClicks',
  'leadGenerationMailContactInfoShares',
  'leadGenerationMailInterestedClicks',
  'likes',
  'oneClickLeadFormOpens',
  'oneClickLeads',
  'opens',
  'otherEngagements',
  'postClickJobApplications',
  'postClickJobApplyClicks',
  'postClickRegistrations',
  'postViewJobApplications',
  'postViewJobApplyClicks',
  'postViewRegistrations',
  'reactions',
  'registrations',
  'sends',
  'shares',
  'talentLeads',
  'textUrlClicks',
  'totalEngagements',
  'videoCompletions',
  'videoFirstQuartileCompletions',
  'videoMidpointCompletions',
  'videoStarts',
  'videoThirdQuartileCompletions',
  'videoViews',
  'viralClicks',
  'viralCommentLikes',
  'viralComments',
  'viralCompanyPageClicks',
  'viralDocumentCompletions',
  'viralDocumentFirstQuartileCompletions',
  'viralDocumentMidpointCompletions',
  'viralDocumentThirdQuartileCompletions',
  'viralDownloadClicks',
  'viralExternalWebsiteConversions',
  'viralExternalWebsitePostClickConversions',
  'viralExternalWebsitePostViewConversions',
  'viralFollows',
  'viralFullScreenPlays',
  'viralImpressions',
  'viralJobApplications',
  'viralJobApplyClicks',
  'viralLandingPageClicks',
  'viralLikes',
  'viralOneClickLeadFormOpens',
  'viralOneClickLeads',
  'viralOtherEngagements',
  'viralPostClickJobApplications',
  'viralPostClickJobApplyClicks',
  'viralPostClickRegistrations',
  'viralPostViewJobApplications',
  'viralPostViewJobApplyClicks',
  'viralPostViewRegistrations',
  'viralReactions',
  'viralRegistrations',
  'viralShares',
  'viralTotalEngagements',
  'viralVideoCompletions',
  'viralVideoFirstQuartileCompletions',
  'viralVideoMidpointCompletions',
  'viralVideoStarts',
  'viralVideoThirdQuartileCompletions',
  'viralVideoViews',
];
export const LinkedInAdsNonDemographicMetrics = [
  'conversionValueInLocalCurrency',
  'cardImpressions',
  'cardClicks',
  'viralCardImpressions',
  'viralCardClicks',
];
export const LinkedInAdsRequiredFields = ['dateRange', 'pivotValues'];

export const LinkedInAdsCampaignType = ['TEXT_AD', 'SPONSORED_UPDATES', 'SPONSORED_INMAILS', 'DYNAMIC'];

export const LinkedInAdsReportKey: TypedDictionary<LinkedInAdsType, string> = {
  campaign: 'campaign_urn',
  creative: 'creative_urn',
  campaign_group: 'campaigngroup_urn',
  conversion: 'conversion_urn',
  member_country: 'geo_id',
  member_region: 'geo_id',
  member_county: 'geo_id',
  member_company: 'companyId',
  member_industry: 'member_industry_id',
  member_seniority: 'member_seniority_id',
  member_job_function: 'member_job_function_id',
  member_job_title: 'member_job_title_id',
  member_country_campaigns: 'geo_id',
  member_region_campaigns: 'geo_id',
  member_county_campaigns: 'geo_id',
  member_company_campaigns: 'companyId',
  member_industry_campaigns: 'member_industry_id',
  member_seniority_campaigns: 'member_seniority_id',
  member_job_function_campaigns: 'member_job_function_id',
  member_job_title_campaigns: 'member_job_title_id',
};

export const LinkedInAdsURNPrefix: TypedDictionary<string, string> = {
  account: 'urn:li:sponsoredAccount:',
  campaign: 'urn:li:sponsoredCampaign:',
  creative: 'urn:li:sponsoredCreative:',
  campaigngroup: 'urn:li:sponsoredCampaignGroup:',
  conversion: 'urn:lla:llaPartnerConversion:',
};

export const LinkedInAdsDictionary: TypedDictionary<LinkedInAdsType, string> = {
  member_industry: 'industries',
  member_industry_campaigns: 'industries',
  member_seniority: 'seniorities',
  member_seniority_campaigns: 'seniorities',
  member_job_function: 'functions',
  member_job_function_campaigns: 'functions',
};

export const LinkedInAdsReverseDictionary: TypedDictionary<LinkedInAdsType, string> = {
  industries: 'member_industry',
  seniorities: 'member_seniority',
  functions: 'member_job_function',
  titles: 'member_job_title',
};

export const LinkedInAdsCompanySizeMap: Dictionary<string> = {
  SIZE_1: '1',
  SIZE_2_TO_10: '2-10',
  SIZE_11_TO_50: '11-50',
  SIZE_51_TO_200: '51-200',
  SIZE_201_TO_500: '201-500',
  SIZE_501_TO_1000: '501-1,000',
  SIZE_1001_TO_5000: '1,001-5,000',
  SIZE_5001_TO_10000: '5,001-10,000',
  SIZE_10001_OR_MORE: '10,001+',
};

// LinkedIn Companies
export const LinkedInCompaniesVideoMetrics = ['VIDEO_VIEW', 'VIEWER', 'TIME_WATCHED', 'TIME_WATCHED_FOR_VIDEO_VIEWS'];

export const LinkedInCompaniesFollower: Dictionary<{name: string; map: string}> = {
  followerCountsByAssociationType: {name: 'associationType', map: 'associationType'},
  followerCountsByGeo: {name: 'geo', map: 'geoRegions'},
  followerCountsBySeniority: {name: 'seniority', map: 'seniorities'},
  followerCountsByIndustry: {name: 'industry', map: 'industries'},
  followerCountsByStaffCountRange: {name: 'staffCountRange', map: 'staffCountRange'},
  followerCountsByFunction: {name: 'function', map: 'functions'},
  followerCountsByGeoCountry: {name: 'geo', map: 'geoCountries'},
};
export const LinkedInCompaniesFollowerLegacyKeys: Dictionary = {
  followerCountsByGeo: 'followerCountsByRegion',
  followerCountsByGeoCountry: 'followerCountsByCountry',
};

export const LinkedInCompaniesPage: Dictionary<{name: string; map: string}> = {
  pageStatisticsByRegion: {name: 'region', map: 'regions'},
  pageStatisticsBySeniority: {name: 'seniority', map: 'seniorities'},
  pageStatisticsByIndustry: {name: 'industry', map: 'industries'},
  pageStatisticsByStaffCountRange: {name: 'staffCountRange', map: 'staffCountRange'},
  pageStatisticsByFunction: {name: 'function', map: 'functions'},
  pageStatisticsByCountry: {name: 'country', map: 'countries'},
  totalPageStatistics: {name: 'total', map: 'total'},
};
