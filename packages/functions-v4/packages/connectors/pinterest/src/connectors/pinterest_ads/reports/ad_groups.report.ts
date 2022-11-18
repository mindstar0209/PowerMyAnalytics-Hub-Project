import {PinterestAdsDimensionsReport} from './_dimensions.report';

export class PinterestAdsAdGroupsReport extends PinterestAdsDimensionsReport {
  type = 'ad_groups';

  joins = {campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']}};

  idKey = 'ad_group_id';
  dateFields = ['created_time', 'start_time', 'end_time', 'updated_time'];
  currencyFields = ['bid_in_micro_currency', 'budget_in_micro_currency'];
  deleteFields = ['optimization_goal_metadata', 'targeting_spec', 'tracking_urls', 'dca_assets'];
}
