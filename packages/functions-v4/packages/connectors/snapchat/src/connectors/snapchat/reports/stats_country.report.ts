import {SnapchatBaseStatsReport} from './_base.campaign.stats.report';

export class SnapchatStatsCountryReport extends SnapchatBaseStatsReport {
  type = 'stats_country';
  breakdownDimension = 'region';

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};
}
