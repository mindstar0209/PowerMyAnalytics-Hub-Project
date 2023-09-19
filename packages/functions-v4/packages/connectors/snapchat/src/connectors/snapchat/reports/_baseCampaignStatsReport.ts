import {SnapchatAccount} from '../../../snapchat.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {campaignReportFields} from '../constants';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {extractAttributionWindow, formatDateRange, validateAndGetADAccount} from './util';
import {SnapchatReportDataConfig} from './_baseAdAccountsReport';

export abstract class SnapchatBaseStatsReport extends ConnectorReport<SnapchatAccount, SnapchatReportDataConfig> {
  abstract breakdownDimension: string;

  maxReportDays = Infinity;
  isDateRangeExclusive = true;
  dataAvailabilityDescription = 'Total by date range - in campaign level';

  async report(account: SnapchatAccount, dateRange: DateRange, config: SnapchatReportDataConfig) {
    const adAccount = validateAndGetADAccount(account, config.ad_account);

    const client = SnapchatAuth.getClient(account);

    const {start, end} = formatDateRange(adAccount.timezone, dateRange);

    const action_report_time = config.conversion_type ? config.conversion_type : 'conversion';
    const windows = extractAttributionWindow(config.attribution_windows);

    const req = await client.getStatsReport(config.ad_account, {
      action_report_time,
      ...windows,
      granularity: 'TOTAL',
      breakdown: 'campaign',
      report_dimension: this.breakdownDimension,
      conversion_source_types: 'total,web,app,offline', // conversion breakout, add column for each type
      start_time: start,
      end_time: end,
      fields: subsetFields(campaignReportFields, config.fields ?? ['conversions']).join(','),
    });
    const report = this.buildDataTotal(req.data.total_stats[0].total_stat, this.type);

    return new DataResponse(report);
  }

  buildDataTotal(res: any, type: string) {
    const date = toShortISO(res.start_time);
    const report: any[] = [];

    res.breakdown_stats.campaign.forEach((campaign: any) => {
      const campaign_id = campaign.id;
      const data = campaign.dimension_stats;
      data.forEach((datum: any) => {
        switch (type) {
          case 'stats_country':
            datum.country = datum.country.toUpperCase();
            break;
          case 'stats_region':
            datum.region = datum.region.toUpperCase();
            break;
        }
        datum.spend = datum.spend ? datum.spend / 1000000 : null;
        datum.conversion_purchases_value = datum.conversion_purchases_value
          ? datum.conversion_purchases_value / 1000000
          : null;
        report.push({
          date,
          campaign_id,
          ...datum,
        });
      });
    });

    return report;
  }

  queries(account: SnapchatAccount) {
    return [];
  }

  reportQueries(account: SnapchatAccount): Dictionary[] {
    const adAccounts = account.adAccounts ?? [];

    return adAccounts.map(a => ({ad_account: a.id}));
  }
}
