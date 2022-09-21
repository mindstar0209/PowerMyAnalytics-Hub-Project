import {PinterestAdsDeliveryMetricsReport} from './_delivery_metrics.report';

export class PinterestAdsAnalyticsReport extends PinterestAdsDeliveryMetricsReport {
  type = 'analytics';

  joins = {
    ads: {
      isUnique: true,
      keys: ['PIN_PROMOTION_ID'],
      extra: {
        ad_groups: {isUnique: true, keys: ['AD_GROUP_ID'], extra: {campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']}}},
      },
    },
  };
}
