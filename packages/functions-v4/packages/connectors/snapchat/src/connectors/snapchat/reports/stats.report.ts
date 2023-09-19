import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {SnapchatReportDataConfig} from './_baseAdAccountsReport';
import {breakdownLevel, statsReportFields} from '../constants';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {toShortISO} from '@pma/shared/utils/date/date';
import {extractAttributionWindow, formatDateRange, validateAndGetADAccount} from './util';

export class SnapchatStatsReport extends ConnectorReport<SnapchatAccount, SnapchatReportDataConfig> {
  type = 'stats';

  maxReportDays = 31;
  isDateRangeExclusive = true;
  joins = {ads: {isUnique: true, keys: ['ad_id']}};
  // stats in ads level. join with tables campaigns and adsquads to get other levels
  dataAvailabilityDescription = '';

  async report(account: SnapchatAccount, dateRange: DateRange, config: SnapchatReportDataConfig) {
    const adAccount = validateAndGetADAccount(account, config.ad_account);

    const {start, end} = formatDateRange(adAccount.timezone, dateRange);

    // stats in ads level. join with tables campaigns and adsquads to get other levels
    const action_report_time = config.conversion_type ? config.conversion_type : 'conversion';

    const windows = extractAttributionWindow(config.attribution_windows);

    let granularity = 'DAY',
      breakdown = 'ad';
    if (config.fields) {
      granularity = !config.fields.includes('date') ? 'TOTAL' : 'DAY';
      breakdown = this.requestLevel(config.fields);
    }

    const client = SnapchatAuth.getClient(account);

    const req = await client.getStatsReport(config.ad_account, {
      action_report_time,
      ...windows,
      granularity,
      breakdown,
      conversion_source_types: 'total,web,app,offline', // conversion breakout, add column for each type
      start_time: start,
      end_time: end,
      fields: subsetFields(statsReportFields, config.fields).join(','),
    });

    const report = this.buildData(req.data, granularity, breakdown);

    return new DataResponse(report);
  }

  // Level priority by order in this dictionary
  requestLevel(fields: string[]): string {
    const level: Dictionary<string[]> = breakdownLevel;
    const subsetTypes: Dictionary<string[]> = {};
    Object.entries(level).forEach(([level, f]) => (subsetTypes[level] = subsetFields(f, fields)));
    const allFields: Set<string> = new Set(flatArrayList(Object.values(subsetTypes)));

    return Object.keys(level).filter(l => subsetTypes[l].length === allFields.size)[0];
  }

  buildData(res: any, granularity: string, breakdown: string) {
    const report: any[] = [];
    const resByLevel =
      granularity === 'DAY'
        ? res.timeseries_stats[0].timeseries_stat.breakdown_stats[breakdown]
        : res.total_stats[0].total_stat.breakdown_stats[breakdown];
    resByLevel.forEach((objLevel: any) => {
      const data = granularity === 'DAY' ? objLevel.timeseries : [objLevel];
      data.forEach((datum: any) => {
        const stats = datum.stats;
        stats.spend = stats.spend ? stats.spend / 1000000 : null;
        stats.conversion_purchases_value = stats.conversion_purchases_value
          ? stats.conversion_purchases_value / 1000000
          : null;
        breakdown = breakdown === 'adsquad' ? 'ad_squad' : breakdown;
        const id = breakdown + '_id';
        report.push({
          date: toShortISO(datum.start_time),
          [id]: objLevel.id,
          ...stats,
        });
      });
    });

    return report;
  }

  queries(account: SnapchatAccount) {
    const adAccounts = account.adAccounts ?? [];

    return adAccounts.map(a => ({
      ad_account: a.id,
      attribution_windows: '',
      conversion_type: '',
    }));
  }
}
