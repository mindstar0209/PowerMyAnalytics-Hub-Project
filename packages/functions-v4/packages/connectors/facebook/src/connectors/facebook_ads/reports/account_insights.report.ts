import {FacebookAdsBaseInsightsReport} from './_base.insights.report';

export class FacebookAdsAccountInsightsReport extends FacebookAdsBaseInsightsReport {
  type = 'account_insights';

  insightsLevel(fields: string[]): string {
    return 'account';
  }
}
