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

export interface OutbrainReportDataConfig extends ReportDataConfig {
  marketer_id: string;
  conversion_type: string;
}

export function buildConversionMetrics(res: DataResponse) {
  res.forEach(datum => {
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
export function removeFormulas(report: DataResponse) {
  report.forEach(datum => {
    outbrainFormulas.forEach((f: any) => {
      delete datum[f];
    });
  });
}

export abstract class BasePerformanceReport extends ConnectorReport<OutbrainAccount, OutbrainReportDataConfig> {
  isCache = false;
  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  abstract buildData(res: DataResponse, startDate: string): DataResponse;

  readonly breakdown: string = '';
  abstract endpoint: string;

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainReportDataConfig) {
    const client = OutbrainAuth.getClient(account);
    const performance = await client.performance(dateRange, config, this.endpoint, this.breakdown);
    const startDate = toShortISO(dateRange.start);

    let report;
    // because of rate limit, if empty array result of 'performance' -> update DB with null rows
    if (!performance.length) {
      report = [{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}];
      return new DataResponse(report);
    }

    this.buildConversionMetricsByCampaigns(performance);
    report = this.buildData(performance, startDate);
    removeFormulas(report);
    return report;
  }

  buildConversionMetricsByCampaigns(res: DataResponse) {
    res.forEach(campaign => {
      buildConversionMetrics(campaign.results);
    });
  }

  async formatReportData(data: DataResponse): Promise<DataResponse> {
    // Expand custom conversions fields
    return data.map(datum => {
      if (datum.custom) {
        const expanded: any = JSON.parse(datum.custom);
        return {...datum, ...expanded};
      }
      return datum;
    });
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
