import {PinterestAdsDeliveryMetricsReport} from './_delivery_metrics.report';

export class PinterestAdsAnalyticsReport extends PinterestAdsDeliveryMetricsReport {
  type = 'analytics';

  joins = {
    ads: {
      isUnique: true,
      keys: ['PIN_PROMOTION_ID'],
    },
  };

  dimensions = ['CAMPAIGN_ID', 'AD_GROUP_ID', 'PIN_ID', 'PIN_PROMOTION_ID'];
  analyticsLevel = 'PIN_PROMOTION';
}
