import {PinterestAdsDeliveryMetricsReport} from './_delivery_metrics.report';

export class PinterestAdsAnalyticsCampaignsReport extends PinterestAdsDeliveryMetricsReport {
  type = 'analytics_campaigns';

  joins = {campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']}};

  dimensions = ['CAMPAIGN_ID'];
  analyticsLevel = 'CAMPAIGN';
}
