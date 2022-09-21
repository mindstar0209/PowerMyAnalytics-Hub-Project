import {PinterestAdsDeliveryMetricsReport} from './_delivery_metrics.report';

export class PinterestAdsAnalyticsAdgroupsReport extends PinterestAdsDeliveryMetricsReport {
  type = 'analytics_adgroups';

  joins = {
    ad_groups: {isUnique: true, keys: ['AD_GROUP_ID'], extra: {campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']}}},
  };
}
