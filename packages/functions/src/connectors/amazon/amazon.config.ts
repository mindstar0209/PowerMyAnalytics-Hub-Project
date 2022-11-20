import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {AmazonAdsCampaignType, AmazonAdsType} from './amazon.connector';

export interface AmazonAdsAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: {
    account: string;
  };
}

export const amazonadsAuthenticationConfig: AmazonAdsAuthenticationConfig = {
  clientId: 'amzn1.application-oa2-client.9b0466e9c442412c8139b154f2e5d7ea',
  clientSecret: 'aeaca67afb2d62f1435767e9c9afbef4bc8cd05c646c9547c9fa91f1fa662f4b',
  tokenHost: 'https://api.amazon.com/auth/o2/',
  tokenPath: 'token',
  authorizationHost: 'https://www.amazon.com/',
  authorizationPath: 'ap/oa',
  authScope: 'profile advertising::campaign_management',
  apiUrl: {
    account: 'https://api.amazon.com/user/profile',
  },
};

export interface AmazonAdsRegion {
  id: string;
  name: string;
  authorizationHostReplace: string;
  tokenHostReplace: string;
  apiUrl: string;
}

export const amazonAdsRegions: Dictionary<AmazonAdsRegion> = {
  na: {
    id: 'na',
    name: 'North America (NA)',
    authorizationHostReplace: 'www',
    tokenHostReplace: '.com',
    apiUrl: 'https://advertising-api.amazon.com/',
  },
  eu: {
    id: 'eu',
    name: 'Europe (EU)',
    authorizationHostReplace: 'eu.account',
    tokenHostReplace: '.co.uk',
    apiUrl: 'https://advertising-api-eu.amazon.com/',
  },
  fe: {
    id: 'fe',
    name: 'Far East (FE)',
    authorizationHostReplace: 'apac.account',
    tokenHostReplace: '.co.jp',
    apiUrl: 'https://advertising-api-fe.amazon.com/',
  },
};

export const amazonAdsSBVideoMetrics: string[] = [
  'video5SecondViews',
  'videoCompleteViews',
  'videoFirstQuartileViews',
  'videoMidpointViews',
  'videoThirdQuartileViews',
  'videoUnmutes',
  'viewableImpressions',
];

// https://advertising.amazon.com/API/docs/en-us/concepts/reporting/report-types#available-metrics
export const amazonAdsMetrics: TypedDictionary<AmazonAdsCampaignType, string[]> = {
  sp: [
    'campaignId',
    'clicks',
    'cost',
    'impressions',
    'attributedConversions14d',
    'attributedConversions14dSameSKU',
    'attributedConversions1d',
    'attributedConversions1dSameSKU',
    'attributedConversions30d',
    'attributedConversions30dSameSKU',
    'attributedConversions7d',
    'attributedConversions7dSameSKU',
    'attributedSales14d',
    'attributedSales14dSameSKU',
    'attributedSales1d',
    'attributedSales1dSameSKU',
    'attributedSales30d',
    'attributedSales30dSameSKU',
    'attributedSales7d',
    'attributedSales7dSameSKU',
    'attributedUnitsOrdered14d',
    'attributedUnitsOrdered14dSameSKU',
    'attributedUnitsOrdered1d',
    'attributedUnitsOrdered1dSameSKU',
    'attributedUnitsOrdered30d',
    'attributedUnitsOrdered30dSameSKU',
    'attributedUnitsOrdered7d',
    'attributedUnitsOrdered7dSameSKU',
  ],
  sb: [
    'campaignId',
    'clicks',
    'cost',
    'impressions',
    'attributedConversions14d',
    'attributedConversions14dSameSKU',
    'attributedDetailPageViewsClicks14d',
    'attributedOrderRateNewToBrand14d',
    'attributedOrdersNewToBrand14d',
    'attributedOrdersNewToBrandPercentage14d',
    'attributedSales14d',
    'attributedSales14dSameSKU',
    'attributedSalesNewToBrand14d',
    'attributedSalesNewToBrandPercentage14d',
    'attributedUnitsOrderedNewToBrand14d',
    'attributedUnitsOrderedNewToBrandPercentage14d',
    'unitsSold14d',
    'dpv14d',
  ].concat(amazonAdsSBVideoMetrics),
  sd: [
    'campaignId',
    'clicks',
    'cost',
    'impressions',
    'attributedConversions14d',
    'attributedConversions14dSameSKU',
    'attributedConversions1d',
    'attributedConversions1dSameSKU',
    'attributedConversions30d',
    'attributedConversions30dSameSKU',
    'attributedConversions7d',
    'attributedConversions7dSameSKU',
    'attributedDetailPageView14d',
    'attributedOrdersNewToBrand14d',
    'attributedSales14d',
    'attributedSales14dSameSKU',
    'attributedSales1d',
    'attributedSales1dSameSKU',
    'attributedSales30d',
    'attributedSales30dSameSKU',
    'attributedSales7d',
    'attributedSales7dSameSKU',
    'attributedSalesNewToBrand14d',
    'attributedUnitsOrdered14d',
    'attributedUnitsOrdered1d',
    'attributedUnitsOrdered30d',
    'attributedUnitsOrdered7d',
    'attributedUnitsOrderedNewToBrand14d',
    'viewAttributedConversions14d',
    'viewAttributedDetailPageView14d',
    'viewAttributedSales14d',
    'viewAttributedUnitsOrdered14d',
    'viewImpressions',
  ],
};

export const amazonAdsReportAdditionalMetrics: TypedDictionary<AmazonAdsType, string[]> = {
  performance_adGroups: ['adGroupId'],
  performance_keywords: ['adGroupId', 'keywordId', 'keywordText', 'matchType'],
  performance_productAds: ['adGroupId', 'asin'],
  performance_ads: ['adGroupId'],
  performance_targets: ['adGroupId', 'targetId', 'targetingExpression', 'targetingText', 'targetingType'],
};

export const amazonAdsAsinsReportMetrics: TypedDictionary<AmazonAdsCampaignType, string[]> = {
  sp: [
    'campaignId',
    'adGroupId',
    'asin',
    'otherAsin',
    'keywordId',
    'keywordText',
    'matchType',
    'attributedSales14dOtherSKU',
    'attributedSales1dOtherSKU',
    'attributedSales30dOtherSKU',
    'attributedSales7dOtherSKU',
    'attributedUnitsOrdered14d',
    'attributedUnitsOrdered14dOtherSKU',
    'attributedUnitsOrdered1d',
    'attributedUnitsOrdered1dOtherSKU',
    'attributedUnitsOrdered30d',
    'attributedUnitsOrdered30dOtherSKU',
    'attributedUnitsOrdered7d',
    'attributedUnitsOrdered7dOtherSKU',
  ],
  sd: [
    'campaignId',
    'adGroupId',
    'asin',
    'otherAsin',
    'attributedSales14dOtherSKU',
    'attributedSales1dOtherSKU',
    'attributedSales30dOtherSKU',
    'attributedSales7dOtherSKU',
    'attributedUnitsOrdered14dOtherSKU',
    'attributedUnitsOrdered1dOtherSKU',
    'attributedUnitsOrdered30dOtherSKU',
    'attributedUnitsOrdered7dOtherSKU',
  ],
};
