import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {OutbrainAccount} from '../../../outbrain.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {validDBName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {outbrainCustomMetrics, outbrainFormulas} from '../constants';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAuth} from '../../../auth/outbrain.auth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';
import {splitDateRange} from '@pma-functions/shared/src/split-date-range/split-date-range';
import {ProviderAccountDocument} from '@pma/functions/lib/src/connectors/base/account.document';

export interface OutbrainReportDataConfig extends ReportDataConfig {
  marketer_id: string;
  page?: number;
  conversion_type?: string;
}

export abstract class _baseReport extends ConnectorReport<OutbrainAccount, OutbrainReportDataConfig> {
  isCache = false;
  isOverrideDb = false; // TODO needed? date invariant report

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainReportDataConfig) {
    const client = OutbrainAuth.getClient(account);
    const performance = await client.performance(dateRange, config, this.endpoint, this.params);

    let report;
    // because of rate limit, if empty array result of 'performance' -> update DB with null rows
    if (performance.data.campaignResults && performance.data.campaignResults.length === 0) {
      const dates = splitDateRange(dateRange, 1).map(d => d.start);
      report = dates.map(date => ({date}));
      return new DataResponse(report);
    }

    const campaignResults = performance.data.campaignResults;
    this.buildConversionMetricsByCampaigns(campaignResults);
    const startDate = toShortISO(dateRange.start);
    report = this.buildData(campaignResults, startDate);

    this.removingFormulas(report); // TODO add test

    return new DataResponse(report, performance.extras);
  }

  buildConversionMetrics(res: any[]) {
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

  abstract buildData(res: any[], startDate?: string): any[];

  abstract params: any;
  abstract endpoint: string;

  buildConversionMetricsByCampaigns(res: any[]) {
    res.forEach(campaign => {
      this.buildConversionMetrics(campaign.results);
    });
  }

  // remove formula fields from results
  removingFormulas(report: any[]) {
    report.forEach(datum => {
      outbrainFormulas.forEach((f: any) => {
        delete datum[f];
      });
    });
  }

  // TODO check functionality
  async formatReportData(data: Dictionary[], account?: ProviderAccountDocument, config?: any) {
    // Expand custom conversions fields
    return data.map(datum => {
      if (datum.custom) {
        const expanded: any = JSON.parse(datum.custom);

        return {...datum, ...expanded};
      }

      return datum;
    });
  }

  queries(account: OutbrainAccount) {
    const marketers = account.marketers ?? [];
    return marketers.map(a => ({
      marketer_id: a.id,
      conversion_type: '',
    }));
  }
}
