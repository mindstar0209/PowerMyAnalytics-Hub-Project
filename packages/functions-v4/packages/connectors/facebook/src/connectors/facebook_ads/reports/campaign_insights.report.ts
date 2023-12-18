import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {FacebookAdsBaseInsightsReport} from './_base.insights.report';

export type FacebookAdsCampaignInsightsReportConfig = ReportDataConfig;

export class FacebookAdsCampaignInsightsReport extends FacebookAdsBaseInsightsReport {
  type = 'campaign_insights';
  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  insightsLevel(fields: string[]): string {
    return 'campaign';
  }
}
