import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyOrdersAndDimensionsReport} from './orders_and_dimensions.report';
import {ShopifyBaseReportConfig} from './_base.report';

export class ShopifyOrdersReport extends ShopifyOrdersAndDimensionsReport {
  type = 'orders';

  joins = {orders_dimensions: {isUnique: true, keys: ['order_id']}};

  async asyncReportData(
    account: ShopifyAccount,
    dateRange: DateRange,
    config: ShopifyBaseReportConfig,
    reportInfo: any,
    reportStatus: any
  ): Promise<DataResponse> {
    const dataGenerator = await super.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
    const data: any[] = Array.from(dataGenerator.data);

    return new DataResponse(data.map(datum => datum[this.type]));
  }

  queries(account: ShopifyAccount) {
    return [];
  }

  reportQueries(account: ShopifyAccount) {
    return super.queries(account);
  }
}
