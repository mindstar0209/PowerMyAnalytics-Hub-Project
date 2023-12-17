import {AmazonMWSAccount} from '../../../amazonmws.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {AmazonMWSByMarketplaceReportConfig, queriesByMarketplace} from './util';
import {BaseReports} from './_baseReports';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';

export class AmazonMWSSalesAndTrafficBase extends BaseReports {
  type = 'sales_and_traffic_by_date_and_asin';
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

  buildData(
    res: DataResponse,
    config: AmazonMWSByMarketplaceReportConfig,
    account: AmazonMWSAccount,
    dateRange: DateRange
  ): DataResponse {
    let data = res.data.salesAndTrafficByAsin ?? [];
    const date = toShortISO(dateRange.start);
    const sales_and_traffic_by_asin = data.map((item: any) => {
      const {parentAsin, childAsin, salesByAsin, trafficByAsin} = item;
      const asin = childAsin;
      delete salesByAsin.orderedProductSales;
      return {
        date,
        parentAsin,
        asin,
        salesByAsin,
        trafficByAsin,
      };
    });
    data = res.data.salesAndTrafficByDate ?? [];
    const sales_and_traffic = data.map((item: any) => {
      const {date, salesByDate, trafficByDate} = item;
      return {
        date,
        sales: salesByDate,
        traffic: trafficByDate,
      };
    });

    return new DataResponse({
      sales_and_traffic_by_asin,
      sales_and_traffic,
    });
  }

  queries(account: AmazonMWSAccount) {
    return queriesByMarketplace(account, 'sales_and_traffic_by_date_and_asin');
  }
}
