import {Dictionary, TypedDictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonAdsCampaignType} from './reports/_baseDimensionsReport';

export interface AmazonV3Configuration {
  adProduct: string;
  columns: string[];
  reportTypeId: string;
  format: string;
  groupBy: string[];
  timeUnit: string;
  filters?: any[];
}

export interface V2Body {
  creativeType?: string;
  segment?: string;
  tactic?: string;
}

export interface AmazonV2Body {
  body?: V2Body;
  reportDate: string;
  metrics: string;
}

export interface AmazonV3Body {
  configuration: AmazonV3Configuration;
  startDate: string;
  endDate: string;
}

export type AmazonBody = AmazonV2Body | AmazonV3Body;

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

export const amazonAdsReportAdditionalMetrics: Dictionary<string[]> = {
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

export interface AmazonMWSMarketplace {
  id: string;
  name: string;
  region: 'na' | 'eu' | 'fe';
  format: string;
  apiUrl: string;
  sales_channel?: string;
  unSupportedReports?: Set<string>;
  supportSponsoredDisplayAds: boolean;
}

// it could be remove in the future when AmazonMWS will migrate
export const amazonMWSMarketplaces: Dictionary<AmazonMWSMarketplace> = {
  ATVPDKIKX0DER: {
    id: 'ATVPDKIKX0DER',
    name: 'United States',
    region: 'na',
    format: 'XXYY-MM-DD',
    sales_channel: 'Amazon.com',
    apiUrl: 'mws.amazonservices.com',
    supportSponsoredDisplayAds: true,
  },
  A2EUQ1WTGCTBG2: {
    id: 'A2EUQ1WTGCTBG2',
    name: 'Canada',
    region: 'na',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.ca',
    sales_channel: 'Amazon.ca',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1AM78C64UM0Y8: {
    id: 'A1AM78C64UM0Y8',
    name: 'Mexico',
    region: 'na',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.com.mx',
    sales_channel: 'Amazon.com.mx',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A2Q3Y263D00KWC: {
    id: 'A2Q3Y263D00KWC',
    name: 'Brazil',
    region: 'na',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.com',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1F83G8C2ARO7P: {
    id: 'A1F83G8C2ARO7P',
    name: 'United Kingdom',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.co.uk',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1PA6795UKMFR9: {
    id: 'A1PA6795UKMFR9',
    name: 'Germany',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.de',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A13V1IB3VIYZZH: {
    id: 'A13V1IB3VIYZZH',
    name: 'France',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.fr',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1RKKUPIHCS9HS: {
    id: 'A1RKKUPIHCS9HS',
    name: 'Spain',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.es',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  APJ6JRA9NG5V4: {
    id: 'APJ6JRA9NG5V4',
    name: 'Italy',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.it',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1805IZSGTT6HS: {
    id: 'A1805IZSGTT6HS',
    name: 'Netherlands',
    region: 'eu',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.nl',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A21TJRUUN4KGV: {
    id: 'A21TJRUUN4KGV',
    name: 'India',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws.amazonservices.in',
    sales_channel: 'Amazon.in',
    supportSponsoredDisplayAds: true,
  },
  A33AVAJ2PDY3EV: {
    id: 'A33AVAJ2PDY3EV',
    name: 'Turkey',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: false,
  },
  A39IBJ37TRP1C6: {
    id: 'A39IBJ37TRP1C6',
    name: 'Australia',
    region: 'fe',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.com.au',
    sales_channel: 'Amazon.com.au',
    unSupportedReports: new Set(['excess_inventory_FBA', 'estimated_fee_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1VC38T7YXB528: {
    id: 'A1VC38T7YXB528',
    name: 'Japan',
    region: 'fe',
    format: 'XXMM-DD-YY', // for example, 20/06/19 as 2020-06-19
    apiUrl: 'mws.amazonservices.jp',
    unSupportedReports: new Set(['estimated_fee_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A2VIGQ35RCS4UG: {
    id: 'A2VIGQ35RCS4UG',
    name: 'United Arab Emirates',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws.amazonservices.ae',
    sales_channel: 'Amazon.ae',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A19VAU5U5O7RUS: {
    id: 'A19VAU5U5O7RUS',
    name: 'Singapore',
    region: 'fe',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws-fe.amazonservices.com',
    unSupportedReports: new Set(['excess_inventory_FBA', 'estimated_fee_FBA']),
    supportSponsoredDisplayAds: false,
  },
  A2NODRKZP88ZB9: {
    id: 'A2NODRKZP88ZB9',
    name: 'Sweden',
    region: 'eu',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.se',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: false,
  },
  A1C3SOZRARQ6R3: {
    id: 'A1C3SOZRARQ6R3',
    name: 'Poland',
    region: 'eu',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.pl',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: false,
  },
  AMEN7PMS3EDWL: {
    id: 'AMEN7PMS3EDWL',
    name: 'Belgium',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.be',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: false,
  },
};
