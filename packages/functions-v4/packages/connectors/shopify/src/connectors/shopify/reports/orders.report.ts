import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyOrdersAndDimensionsReport, ShopifyOrdersAndDimensionsReportConfig} from './orders_and_dimensions.report';

export class ShopifyOrdersReport extends ShopifyOrdersAndDimensionsReport {
  type = 'orders';

  joins = {orders_dimensions: {isUnique: true, keys: ['order_id']}};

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
