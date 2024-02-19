import {AmazonMWSAccount} from '../../../amazonmws.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {AmazonMWSByMarketplaceReportConfig, queriesByMarketplace} from './util';
import {BaseReports} from './_baseReports';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';
import {sql} from '@pma-functions/core/src/services';

export class AmazonMWSBaseSalesAndTraffic extends BaseReports {
  type = 'base sales and traffic';
  reportType = 'GET_SALES_AND_TRAFFIC_REPORT';
  isJSON = true;

  dataAvailabilityDescription = 'This report is available for the past 2 years';
  dataAvailabilityDays = {start: 0, end: 729};
  maxReportDays = 729;
  isDateRangeExclusive = false;

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSByMarketplaceReportConfig) {
    const client = AmazonMWSAuth.getClient(account);

    const otherParams = {
      dataStartTime: dateRange.start,
      dataEndTime: dateRange.end,
      reportOptions: {
        dateGranularity: 'DAY',
        asinGranularity: 'SKU',
      },
    };
    // https://developer-docs.amazon.com/sp-api/docs/report-type-values-analytics
    return client.spByMarketplaceReport(this.reportType, config.marketplace_id, otherParams);
  }

  async getOrdersRows(account: AmazonMWSAccount, asin: string, currencyCode: string, dateRange: DateRange) {
    return await sql.query(
      `SELECT item_price,product_name FROM amazonmws_orders WHERE account_id="${
        account.id
      }" AND asin="${asin}" AND currency="${currencyCode}" AND date BETWEEN "${toShortISO(
        dateRange.start
      )}" AND "${toShortISO(dateRange.end)} 23:59:59"`
    );
  }

  async buildData(
    res: DataResponse,
    config: AmazonMWSByMarketplaceReportConfig,
    account: AmazonMWSAccount,
    dateRange: DateRange
  ): Promise<DataResponse> {
    if (this.type === 'sales_and_traffic_by_asin') {
      const data = res.data.salesAndTrafficByAsin ?? [];
      const date = toShortISO(dateRange.start);
      const sales_and_traffic_by_asin = await Promise.all(
        data.map(async (item: any) => {
          const {sku, salesByAsin, trafficByAsin} = item;
          const parent_asin = item.parentAsin;
          const asin = item.childAsin;
          const currencyCode = item.salesByAsin.orderedProductSales.currencyCode;

          delete salesByAsin.orderedProductSales;
          // TODO check if can translate currency to marketplace_id
          const orders = await this.getOrdersRows(account, asin, currencyCode, dateRange);
          const orderedProductSales = orders.reduce((accumulator: any, currentPrice: any) => {
            return accumulator + currentPrice.item_price;
          }, 0);
          const title = orders[0]?.product_name;

          return {
            date,
            parent_asin,
            asin,
            sku,
            salesByAsin,
            trafficByAsin,
            orderedProductSales,
            title,
          };
        })
      );

      return new DataResponse(sales_and_traffic_by_asin);
    } else {
      const data = res.data.salesAndTrafficByDate ?? [];
      const sales_and_traffic = data.map((item: any) => {
        const {date, salesByDate, trafficByDate} = item;
        return {
          date,
          sales: salesByDate,
          traffic: trafficByDate,
        };
      });
      return new DataResponse(sales_and_traffic);
    }
  }

  queries(account: AmazonMWSAccount) {
    return queriesByMarketplace(account, '');
  }
}
