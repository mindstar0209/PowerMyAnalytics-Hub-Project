import {AmazonMWSAccount} from '../../../amazonmws.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMWSByMarketplaceReportConfig} from './util';
import {BaseReports} from './_baseReports';

export class AmazonMWSSalesAndReport extends BaseReports {
  type = 'sales_and_report';
  reportType = 'GET_SALES_AND_TRAFFIC_REPORT';

  // isLive = false;
  // dataAvailabilityDescription = 'fees can fetch only 180 days back from today';
  // dataAvailabilityDays = {start: 0, end: 179};
  // maxReportDays = 180;
  // isDateRangeExclusive = true;

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSByMarketplaceReportConfig) {
    const client = AmazonMWSAuth.getClient(account);

    const res: DataResponse = await client.spByMarketplaceTrafficReport(
      this.reportType,
      config.marketplace_id,
      dateRange
    );
    return this.buildData(res);
  }

  buildData(res: DataResponse): DataResponse {
    return res.map((item: any) => ({
      orderedProductSales: item.salesByDate.orderedProductSales.amount,
      averageSalesPerOrderItem: item.salesByDate.averageSalesPerOrderItem.amount,
      averageUnitsPerOrderItem: item.salesByDate.averageUnitsPerOrderItem,
      unitsRefunded: item.salesByDate.unitsRefunded,
      refundRate: item.salesByDate.refundRate,
      claimsGranted: item.salesByDate.claimsGranted,
      claimsAmount: item.salesByDate.claimsAmount.amount,
      shippedProductSales: item.salesByDate.shippedProductSales.amount,
      unitsShipped: item.salesByDate.unitsShipped,
      ordersShipped: item.salesByDate.ordersShipped,
      ...item.trafficByDate,
      date: item.date,
    }));
  }

  queries(account: AmazonMWSAccount) {
    return [{['account_id']: account.id}];
  }
}
