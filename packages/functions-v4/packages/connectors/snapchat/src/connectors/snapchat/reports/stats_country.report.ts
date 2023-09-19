import {SnapchatBaseStatsReport} from './_baseCampaignStatsReport';

export class SnapchatStatsCountryReport extends SnapchatBaseStatsReport {
  type = 'stats_country';
  breakdownDimension = 'region';

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};
}
