import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import {
  arrayToString,
  tiktokAudience,
  tiktokAudienceMetrics,
  tiktokDimensions,
  TikTokParams,
  TikTokReportDataConfig,
} from '../constants';
import {toShortISO} from '@pma/shared/utils/date/date';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import * as httpErrors from 'http-errors';

export abstract class TikTokBaseDimensionsReport extends DateInvariantConnectorReport<TikTokAccount> {
  abstract buildParams(config: TikTokReportDataConfig, dateRange: DateRange): TikTokParams;
  abstract buildData(data: DataResponse, start: string, dimensions?: any): DataResponse;

  defaultBuildParams(config: TikTokReportDataConfig, dateRange: DateRange): TikTokParams {
    const reportType = 'AUDIENCE';
    const level = 'AUCTION_ADVERTISER';
    const metrics = tiktokAudienceMetrics;
    let dimensions = ['advertiser_id', 'stat_time_day'];
    dimensions = dimensions.concat(tiktokDimensions[this.type]);

    return {
      advertiser_id: config.account_id,
      report_type: reportType,
      data_level: level,
      start_date: toShortISO(dateRange.start),
      end_date: toShortISO(dateRange.end),
      metrics: arrayToString(metrics),
      dimensions: arrayToString(dimensions),
      page_size: 1000,
      ...config.page,
    };
  }

  defaultBuildData(data: DataResponse, start: string): DataResponse {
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

  buildDimension(data: DataResponse, dimensions: any) {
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

    let res = await client.insightsReports(params);

    const dimensions = params.dimensions;

    res = this.buildData(res, toShortISO(dateRange.start), dimensions);

    // generate null rows for dates that not in the report
    if (!config.page) {
      // padding only on first page with start and end date
      return res.concat([{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}]);
    }

    return res;
  }

  queries(account: TikTokAccount) {
    const accounts = account.advertisers || [];

    return accounts.map(a => ({account_id: a.id}));
  }
}
