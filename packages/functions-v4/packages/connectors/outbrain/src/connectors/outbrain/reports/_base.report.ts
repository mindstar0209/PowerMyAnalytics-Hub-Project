import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {OutbrainAccount} from '../../../outbrain.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {validDBName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {outbrainCustomMetrics} from '../constants';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAuth} from '../../../auth/outbrain.auth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';

export interface OutbrainReportDataConfig extends ReportDataConfig {
  marketer_id: string;
  conversion_type: string;
}

export const outbrainFormulas: string[] = [
  'ctr',
  'ecpc',
  'conversionRate',
  'viewConversionRate',
  'cpa',
  'totalCpa',
  'totalAverageValue',
  'averageValue',
  'viewAverageValue',
  'roas',
  'totalRoas',
];

export abstract class BasePerformanceReport extends ConnectorReport<OutbrainAccount, OutbrainReportDataConfig> {
  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  abstract buildData(res: DataResponse, startDate: string): DataResponse;

  abstract endpoint: string;
  readonly breakdown: string = '';

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainReportDataConfig) {
    const client = OutbrainAuth.getClient(account);
    const performance = await client.performance(dateRange, config, this.endpoint, this.breakdown);

    let report;
    console.log(1234, performance);
    // because of rate limit, if empty array result of 'performance' -> update DB with null rows
    if (!performance.length) {
      report = [{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}];
      return new DataResponse(report, performance.extras);
    }

    const startDate = toShortISO(dateRange.start);

    buildConversionMetricsByCampaigns(performance);
    report = this.buildData(performance, startDate);
    removeFormulas(report);
    return report;
  }

  queries(account: OutbrainAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: OutbrainAccount) {
    const marketers = account.marketers ?? [];
    return marketers.map(a => ({
      marketer_id: a.id,
      conversion_type: '',
    }));
  }
}

export function buildConversionMetricsByCampaigns(res: DataResponse) {
  res.forEach(campaign => {
    buildConversionMetrics(campaign.results);
  });
}

export function buildConversionMetrics(data: DataResponse) {
  data.forEach(datum => {
    if (datum.metrics.conversionMetrics) {
      // when no conversion there is no conversionMetrics entry
      const custom: Dictionary = {};

      datum.metrics.conversionMetrics.forEach((conv: any) => {
        const convDBName = validDBName(conv.name);

        outbrainCustomMetrics.forEach(key => {
          const value = conv[key];
          if (value !== 0) {
            // in custom store only valuable data
            custom[`${key}_${convDBName}`] = value;
          }
        });
      });
      datum.metrics.custom = JSON.stringify(custom);
      delete datum.metrics.conversionMetrics;
    }
  });
}

// remove formula fields from results
export function removeFormulas(res: DataResponse) {
  res.forEach(datum => {
    outbrainFormulas.forEach((f: any) => {
      delete datum[f];
    });
  });
}
