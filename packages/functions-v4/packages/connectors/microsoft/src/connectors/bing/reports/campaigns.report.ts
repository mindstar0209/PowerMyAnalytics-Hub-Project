import {BingPerformanceReport} from './_performance.report';

export class BingCampaignsReport extends BingPerformanceReport {
  type = 'campaigns';

  reportType = 'CampaignPerformanceReport';
  requiredFields = ['CampaignId', 'Clicks'];
  supportedFields = ['TimePeriod', 'CampaignId', 'Clicks', 'Spend', 'Impressions', 'Conversions', 'Assists', 'Revenue'];
  hasPerformanceStatistics = true;
}
