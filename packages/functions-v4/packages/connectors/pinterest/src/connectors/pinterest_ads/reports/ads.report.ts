import {PinterestAdsInsightsReport} from './_insights.report';

export class PinterestAdsAdsReport extends PinterestAdsInsightsReport {
  type = 'ads';

  joins = {
    ad_groups: {isUnique: true, keys: ['AD_GROUP_ID'], extra: {campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']}}},
    campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']},
  };
}
