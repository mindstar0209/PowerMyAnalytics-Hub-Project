import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyOrdersAndDimensionsReport, ShopifyOrdersAndDimensionsReportConfig} from './orders_and_dimensions.report';

export type ShopifyOrdersDimensionsReportConfig = ReportDataConfig;

export class ShopifyOrdersDimensionsReport extends ShopifyOrdersAndDimensionsReport {
  type = 'orders_dimensions';

  async asyncReportData(
    account: ShopifyAccount,
    dateRange: DateRange,
    config: ShopifyOrdersAndDimensionsReportConfig,
    reportInfo: any,
    reportStatus: any
  ): Promise<DataResponse> {
    const data = await super.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
    return data.map(datum => datum[this.type]);
  }

  queries(account: ShopifyAccount) {
    return [];
  }

  reportQueries(account: ShopifyAccount) {
    return super.queries(account);
  }
}
