import {SnapchatBaseStatsReport} from './_baseCampaignStatsReport';

export class SnapchatStatsRegionReport extends SnapchatBaseStatsReport {
  type = 'stats_region';
  breakdownDimension = 'country';

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};
}
