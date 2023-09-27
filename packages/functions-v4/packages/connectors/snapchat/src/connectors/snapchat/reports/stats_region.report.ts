import {SnapchatBaseStatsReport} from './_base.campaign.stats.report';

export class SnapchatStatsRegionReport extends SnapchatBaseStatsReport {
  type = 'stats_region';
  breakdownDimension = 'country';

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};
}
