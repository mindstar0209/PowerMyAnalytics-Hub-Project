import {SnapchatBaseStatsReport} from './_base.campaign.stats.report';

export class SnapchatStatsCountryReport extends SnapchatBaseStatsReport {
  type = 'stats_country';
  breakdownDimension = 'country';

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  buildDatum(datum: any) {
    datum.country = datum.country.toUpperCase();
  }
}
