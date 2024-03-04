import {FacebookAdsBaseInsightsReport} from './_base.insights.report';

export class FacebookAdsCampaignInsightsReport extends FacebookAdsBaseInsightsReport {
  type = 'campaign_insights';
  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  insightsLevel(fields: string[]): string {
    return 'campaign';
  }
}
