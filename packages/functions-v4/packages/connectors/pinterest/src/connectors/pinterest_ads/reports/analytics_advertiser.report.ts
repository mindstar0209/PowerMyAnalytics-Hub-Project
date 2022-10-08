import {PinterestAdsDeliveryMetricsReport} from './_delivery_metrics.report';

export class PinterestAdsAnalyticsAdvertiserReport extends PinterestAdsDeliveryMetricsReport {
  type = 'analytics_advertiser';

  analyticsLevel = 'ADVERTISER';
}
