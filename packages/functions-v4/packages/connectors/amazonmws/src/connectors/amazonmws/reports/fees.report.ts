import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {toShortISO} from '@pma/shared/utils/date/date';
import {Amazonmwsauth} from '../../../auth/amazonmwsauth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface AmazonMwsFeesReportConfig extends ReportDataConfig {
  marketplace_id?: string;
}

export class AmazonMwsFeesReport extends ConnectorReport<AmazonMwsAccount, AmazonMwsFeesReportConfig> {
  type = 'fees';

  asyncPollingWait = 2000;
  isCache = true;
  dataAvailabilityDescription = 'fees can fetch only 180 days back from today';
  dataAvailabilityDays = {start: 0, end: 179};
  maxReportDays = 180;
  isDateRangeExclusive = true;

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsFeesReportConfig) {
    const client = Amazonmwsauth.getClient(account);

    dateRange.start.setTime(dateRange.start.getTime() - dateRange.start.getTimezoneOffset() * 60 * 1000);
    dateRange.end.setTime(dateRange.end.getTime() - dateRange.end.getTimezoneOffset() * 60 * 1000);

    const otherParams = config.page
      ? {query: {NextToken: config.page}}
      : {
          query: {
            PostedAfter: toShortISO(dateRange.start),
            PostedBefore: toShortISO(dateRange.end),
          },
        };
    const res: DataResponse = await client.fees(otherParams);
    return this.buildDataFees(res);
  }

  buildDataFees(res: DataResponse): DataResponse {
    function processCharges(data: any, item: any, report: any[]) {
      item.ItemChargeList?.forEach((e: any) => {
        if (e.ChargeAmount.CurrencyAmount !== 0) {
          report.push({
            ...data,
            category: 'ItemCharges',
            type: e.ChargeType,
            amount: e.ChargeAmount.CurrencyAmount,
            currency: e.ChargeAmount.CurrencyCode,
          });
        }
      });
    }

    function processFees(data: any, item: any, report: any[]) {
      const feeArray = Array.isArray(item.ItemFeeList) ? item.ItemFeeList : [item.ItemFeeList];
      feeArray.forEach((e: any) => {
        if (e.FeeAmount.CurrencyAmount !== 0) {
          report.push({
            ...data,
            category: 'ItemFees',
            type: e.FeeType,
            amount: -e.FeeAmount.CurrencyAmount,
            currency: e.FeeAmount.CurrencyCode,
          });
        }
      });
    }

    function processPromotions(data: any, item: any, report: any[]) {
      item.PromotionList?.forEach((e: any) => {
        if (e.PromotionAmount.CurrencyAmount !== 0) {
          report.push({
            ...data,
            category: 'ItemPromotions',
            type: e.PromotionId,
            amount: e.PromotionAmount.CurrencyAmount,
            currency: e.PromotionAmount.CurrencyCode,
          });
        }
      });
    }

    const report: any[] = [];

    res.filter(Boolean).forEach((order: any) => {
      const {PostedDate, AmazonOrderId} = order;

      const items = Array.isArray(order.ShipmentItemList) ? order.ShipmentItemList : [order.ShipmentItemList];

      items.forEach((item: any) => {
        const {OrderItemId, SellerSKU} = item;
        const data = {date: PostedDate, amazon_order_id: AmazonOrderId, OrderItemId, sku: SellerSKU};

        processCharges(data, item, report);
        processFees(data, item, report);
        processPromotions(data, item, report);
      });
    });

    return new DataResponse(report, res.extras);
  }

  queries(account: AmazonMwsAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: AmazonMwsAccount) {
    return [{['account_id']: account.id}];
  }
}
