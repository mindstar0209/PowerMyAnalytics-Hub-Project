import {PinterestAdsInsightsReport} from './_insights.report';

export class PinterestAdsAdGroupsReport extends PinterestAdsInsightsReport {
  type = 'ad_groups';
  joins = {campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']}};
}
