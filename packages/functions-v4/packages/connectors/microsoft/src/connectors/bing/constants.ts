import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

// fallback fields
export const utmMapping: Dictionary = {
  DestinationUrl_utm_campaign: 'CampaignName',
  DestinationUrl_utm_content: 'AdGroupName',
  DestinationUrl_utm_term: 'Keyword',
};

export const urlVariables = {
  // For google analytics
  Campaign: 'CampaignName',
  AdGroup: 'AdGroupName',
  KeyWord: 'Keyword',
  QueryString: 'SearchQuery',

  // For other
  MatchType: 'BidMatchType',
  device: 'DeviceType',
  CampaignId: 'CampaignId',
  AdGroupId: 'AdGroupId',
  AdId: 'AdId',
  Network: 'Network',
  KeywordId: 'KeywordId',
};

export const performanceStatisticsFields = [
  'ImpressionSharePercent',
  'ClickSharePercent',
  'ImpressionLostToBudgetPercent',
  'ImpressionLostToRankAggPercent',
  'ExactMatchImpressionSharePercent',
  'AbsoluteTopImpressionSharePercent',
  'TopImpressionShareLostToRankPercent',
  'TopImpressionShareLostToBudgetPercent',
  'AbsoluteTopImpressionShareLostToRankPercent',
  'AbsoluteTopImpressionShareLostToBudgetPercent',
  'TopImpressionSharePercent',
  'AbsoluteTopImpressionRatePercent',
  'TopImpressionRatePercent',
  'AudienceImpressionSharePercent',
  'AudienceImpressionLostToRankPercent',
  'AudienceImpressionLostToBudgetPercent',
];
export const removeWhenUsePerformanceStatisticsFields = ['TopVsOther', 'BidMatchType', 'DeviceOS'];
