import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import * as httpErrors from 'http-errors';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {arrayToString} from '../../../api/tiktok.api';
import {tiktokAudience} from '../constants';

export interface TikTokReportDataConfig extends ReportDataConfig {
  account_id: string;
}

export interface TikTokInsightsParams {
  advertiser_id: string;
  report_type: string;
  data_level: string;
  start_date: string;
  end_date: string;
  metrics: string;
  dimensions: string[] | string;
  page_size: 1000;
  page?: number;
}

export abstract class TikTokBaseInsightsReports extends ConnectorReport<TikTokAccount> {
  maxReportDays = 30;

  abstract report_type: string;
  abstract data_level: string;
  abstract metrics: string[];
  abstract dimensions: string[];

  buildParams(config: TikTokReportDataConfig, dateRange: DateRange): TikTokInsightsParams {
    return {
      advertiser_id: config.account_id,
      report_type: this.report_type,
      data_level: this.data_level,
      start_date: toShortISO(dateRange.start),
      end_date: toShortISO(dateRange.end),
      metrics: arrayToString(this.metrics),
      dimensions: arrayToString(this.dimensions),
      page_size: 1000,
      ...config.page,
    };
  }

  buildData(data: DataResponse, start: string): DataResponse {
    return data.map((datum: any) => {
      datum.dimensions.date = datum.dimensions.stat_time_day || start;
      delete datum.dimensions.stat_time_day;

      datum.metrics.real_time_result = datum.metrics.real_time_result === '-' ? null : datum.metrics.real_time_result;

      const allFields = {...datum.metrics, ...datum.dimensions};
      const array = ['gender', 'age', 'country_code', 'platform', 'placement'];

      array.forEach(f => (allFields[f] === 'None' ? (allFields[f] = null) : allFields[f]));
      return allFields;
    });
  }

  buildAudienceDimensions(data: DataResponse, dimensions: any) {
    data.forEach(datum => {
      Object.keys(tiktokAudience).forEach(d => {
        if (dimensions.includes(d.split('_')[0])) {
          // placement is actually placement_id
          datum[d] = tiktokAudience[d][datum[d]] || readableName(datum[d]);
        }
      });
    });
  }

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    const adAccount = (account.advertisers || []).find(a => a.id === config.account_id);
    if (!adAccount) {
      throw new httpErrors.BadRequest('Ad account not found');
    }
    const client = TikTokAuth.getClient(account);

    const params = this.buildParams(config, dateRange);
    const report = await client.insightsReports(params);

    this.buildData(report, toShortISO(dateRange.start));

    // generate null rows for dates that not in the report
    if (!config.page) {
      // padding only on first page with start and end date
      return report.concat([{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}]);
    }

    return report;
  }

  queries(account: TikTokAccount) {
    const accounts = account.advertisers ?? [];

    return accounts.map(a => ({account_id: a.id}));
  }
}
