import {FacebookAdsBaseInsightsReport} from './_base.insights.report';

export class FacebookAdsInsightsReport extends FacebookAdsBaseInsightsReport {
  type = 'insights';

  joins = {
    campaigns: {isUnique: true, keys: ['campaign_id']},
    adsets: {isUnique: true, keys: ['adset_id']},
    ads: {isUnique: true, keys: ['ad_id']},
  };

  insightsLevel(fields: string[]): string {
    const fieldsPrefixSet = new Set(fields.map(f => f.split('_')[0]));
    for (const level of ['ad', 'adset', 'campaign']) {
      if (fieldsPrefixSet.has(level)) {
        return level;
      }
    }
    if (fieldsPrefixSet.has('objective')) {
      return 'campaign';
    }
    return 'account';
  }
}
