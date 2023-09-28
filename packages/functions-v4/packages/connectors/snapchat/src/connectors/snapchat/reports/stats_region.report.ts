import {SnapchatBaseStatsReport} from './_base.campaign.stats.report';

export class SnapchatStatsRegionReport extends SnapchatBaseStatsReport {
  type = 'stats_region';
  breakdownDimension = 'region';

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  buildDatum(datum: any) {
    datum.region = datum.region.toUpperCase();
  }
}
