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
    'date',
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
    'date',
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

// Preserve legacy fields names -> API new names
export const amazonFieldsLegacyToAPI: Dictionary<string> = {
  asin: 'advertisedAsin',
  attributedConversions1d: 'purchases1d',
  attributedConversions7d: 'purchases7d',
  attributedConversions14d: 'purchases14d',
  attributedConversions30d: 'purchases30d',
  attributedConversions1dSameSKU: 'purchasesSameSku1d',
  attributedConversions7dSameSKU: 'purchasesSameSku7d',
  attributedConversions14dSameSKU: 'purchasesSameSku14d',
  attributedConversions30dSameSKU: 'purchasesSameSku30d',
  attributedUnitsOrdered1d: 'unitsSoldClicks1d',
  attributedUnitsOrdered7d: 'unitsSoldClicks7d',
  attributedUnitsOrdered14d: 'unitsSoldClicks14d',
  attributedUnitsOrdered30d: 'unitsSoldClicks30d',
  attributedSales1d: 'sales1d',
  attributedSales7d: 'sales7d',
  attributedSales14d: 'sales14d',
  attributedSales30d: 'sales30d',
  attributedSales1dSameSKU: 'attributedSalesSameSku1d',
  attributedSales7dSameSKU: 'attributedSalesSameSku7d',
  attributedSales14dSameSKU: 'attributedSalesSameSku14d',
  attributedSales30dSameSKU: 'attributedSalesSameSku30d',
  attributedUnitsOrdered1dSameSKU: 'unitsSoldSameSku1d',
  attributedUnitsOrdered7dSameSKU: 'unitsSoldSameSku7d',
  attributedUnitsOrdered14dSameSKU: 'unitsSoldSameSku14d',
  attributedUnitsOrdered30dSameSKU: 'unitsSoldSameSku30d',
  attributedUnitsOrdered1dOtherSKU: 'unitsSoldOtherSku1d',
  attributedUnitsOrdered7dOtherSKU: 'unitsSoldOtherSku7d',
  attributedUnitsOrdered14dOtherSKU: 'unitsSoldOtherSku14d',
  attributedUnitsOrdered30dOtherSKU: 'unitsSoldOtherSku30d',
  attributedSales1dOtherSKU: 'salesOtherSku1d',
  attributedSales7dOtherSKU: 'salesOtherSku7d',
  attributedSales14dOtherSKU: 'salesOtherSku14d',
  attributedSales30dOtherSKU: 'salesOtherSku30d',
  attributedConversions1dOtherSKU: 'purchasesOtherSku1d',
  attributedConversions7dOtherSKU: 'purchasesOtherSku7d',
  attributedConversions14dOtherSKU: 'purchasesOtherSku14d',
  attributedConversions30dOtherSKU: 'purchasesOtherSku30d',
  attributedKindleEditionNormalizedPagesRead14d: 'kindleEditionNormalizedPagesRead14d',
  attributedKindleEditionNormalizedPagesRoyalties14d: 'kindleEditionNormalizedPagesRoyalties14d',
  keywordText: 'keyword',
  currency: 'campaignBudgetCurrencyCode',
  campaignRuleBasedBudget: 'campaignRuleBasedBudgetAmount',
  applicableBudgetRuleId: 'campaignApplicableBudgetRuleId',
  applicableBudgetRuleName: 'campaignApplicableBudgetRuleName',
  otherAsin: 'purchasedAsin',
  targetingText: 'targeting',
  placement: 'placementClassification',
  newToBrandOrders14d: 'newToBrandPurchases14d',
  newToBrandOrdersPercentage14d: 'newToBrandPurchasesPercentage14d',
  campaignBudget: 'campaignBudgetAmount',
  biddingStrategy: 'campaignBiddingStrategy',
  sku: 'advertisedSku',
  query: 'searchTerm',
  targetId: 'keywordId',
  keywordStatus: 'adKeywordStatus',
  targetingExpression: 'keyword',
  targetingType: 'keywordType',
};

export const spCampaignReportIdFields = ['campaignBiddingStrategy', 'costPerClick'];

export const campaignBiddingStrategy: Dictionary<string> = {
  legacy: 'Dynamic bids - down only',
  optimizeForSales: 'Dynamic bids - up and down',
  manual: 'Fixed bids',
};
