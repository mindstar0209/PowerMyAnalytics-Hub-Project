import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {
  ConnectorReport,
  dateInvariantDecorator,
} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {DataResponse, DateSplitComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import fetch from 'node-fetch';
import {filterGenerator, mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';
import {ShopifyAccount} from '../../../shopify.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {canSplitDateRange, equallySplitDateRange} from '@pma-functions/shared/src/split-date-range/split-date-range';
import {ProviderAccount} from '@pma/shared/types/account';
import {wait} from '@pma/shared/utils/wait/wait';

export type ShopifyBaseReportConfig = ReportDataConfig;

export abstract class ShopifyBaseReport extends ConnectorReport<ShopifyAccount, ShopifyBaseReportConfig> {
  isLive = false; // no live reports because of the bulk operations limit (only 1 at time)
  isDateRangeExclusive = false;

  firstBackfillDays = 90;

  async asyncReportStatus(
    account: ShopifyAccount,
    dateRange: DateRange,
    config: ShopifyBaseReportConfig,
    reportInfo: any
  ): Promise<any> {
    const client = ShopifyAuth.getClient(account);

    const reportStatus = await client.bulkOperationStatus(reportInfo);

    const status = reportStatus.status;
    switch (status) {
      case 'COMPLETED':
        return reportStatus;
      // US Vs. UK English
      case 'CANCELLED':
      case 'CANCELED':
        throw new httpErrors.InternalServerError('Report Cancelled');
      case 'FAILED':
        console.error(`${status} - ${reportStatus.errorCode}`);

        const dRange = {...dateRange, exclusive: this.isDateRangeExclusive};

        // Split date range, reset async
        if (canSplitDateRange(dRange)) {
          const dateRanges = equallySplitDateRange(dRange);
          console.info('Data limit reached. Splitting request by date', dateRanges);
          return new DataResponse(
            [],
            dateRanges.map(({start, end}) => new DateSplitComplexResponse(start, end, true))
          );
        }

        throw new TryAgainSoonResetAuxiliaryError();
      case 'EXPIRED':
        throw new TryAgainSoonResetAuxiliaryError();
    }

    // report is not yet ready
    // https://community.shopify.com/c/authentication-and-access/surge-in-430-status-code-inspite-of-using-buy-identity-header/td-p/2178930
    await wait(5000);
    return false;
  }

  async downloadReport(url: string): Promise<Generator> {
    const r = await fetch(url);
    const t = await r.text();
    return mapGenerator(
      filterGenerator(t.split('\n'), (row: any) => Boolean(row)),
      (row: any) => JSON.parse(row)
    );
  }

  async asyncReportData(
    account: ShopifyAccount,
    dateRange: DateRange,
    config: ShopifyBaseReportConfig,
    reportInfo: any,
    reportStatus: any
  ): Promise<DataResponse> {
    if (!reportStatus.url) {
      // done with no data
      return new DataResponse([]);
    }

    const data = await this.downloadReport(reportStatus.url);
    console.info('done downloading');

    const report = this.buildData(data);

    return new DataResponse(report, []).tz(account.timezone);
  }

  extractId(id: string) {
    return id.split('/')[4];
  }

  abstract buildData(res: Generator): Generator;

  queries(account: ProviderAccount): Dictionary[] {
    return [{shop_id: account.id}];
  }
}

@dateInvariantDecorator
export abstract class ShopifyDateInvariantBaseReport extends ShopifyBaseReport {}
