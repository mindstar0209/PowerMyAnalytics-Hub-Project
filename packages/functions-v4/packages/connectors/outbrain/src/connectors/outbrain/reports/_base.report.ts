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
import {splitDateRange} from '@pma-functions/shared/src/split-date-range/split-date-range';
import moment from 'moment-timezone';

export interface OutbrainCampaignsReportConfig extends ReportDataConfig {
  marketer_id: string;
  page?: number;
  conversion_type?: string;
}

export abstract class _baseReport extends ConnectorReport<OutbrainAccount, OutbrainCampaignsReportConfig> {
  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    const client = OutbrainAuth.getClient(account);
    const performance = await client.performance(dateRange, config, this.endpoint, this.params);
    // because of rate limit, prevent live request for today and yesterday (break the report because of ~14 components)
    const diff = Boolean(moment(new Date()).diff(moment(new Date(dateRange.start)), 'hours') + 1 < 48);
    console.log('diff', diff);
    if (config.fields && config.type === 'performance' && diff) {
      return new DataResponse([]);
    }
    let report;
    //because of rate limit, if empty array result of 'performance' -> update DB with null rows
    if (!performance.data.campaignResults.length && config.type === 'performance') {
      const dates = splitDateRange(dateRange, 1).map(d => d.start);
      report = dates.map(date => ({date}));
      return new DataResponse(report, performance.extras);
    }

    this.buildConversionMetricsByCampaigns(performance.data.campaignResults);
    const startDate = toShortISO(dateRange.start);
    report = this.buildData(performance.data.campaignResults, startDate);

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

  queries(account: OutbrainAccount) {
    const marketers = account.marketers || [];
    return marketers.map(a => ({marketer_id: a.id}));
  }
}
