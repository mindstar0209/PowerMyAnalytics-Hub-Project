import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyOrdersAndDimensionsReport} from './orders_and_dimensions.report';
import {ShopifyBaseReportConfig} from './_base.report';
import {mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';

export class ShopifyOrdersReport extends ShopifyOrdersAndDimensionsReport {
  type = 'orders';
  isCache = true;

  joins = {orders_dimensions: {isUnique: true, keys: ['order_id']}};

  parent = new ShopifyOrdersAndDimensionsReport();

  async asyncReportData(
    account: ShopifyAccount,
    dateRange: DateRange,
    config: ShopifyBaseReportConfig,
    reportInfo: any,
    reportStatus: any
  ): Promise<DataResponse> {
    const dataGenerator = await super.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
    const ordersGenerator = mapGenerator(dataGenerator.data, (datum: any) => datum[this.type]);

    return new DataResponse(ordersGenerator);
  }

  queries(account: ShopifyAccount) {
    return [];
  }

  reportQueries(account: ShopifyAccount) {
    return super.queries(account);
  }
}
