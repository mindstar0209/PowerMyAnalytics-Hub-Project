import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {toShortISO} from '@pma/shared/utils/date/date';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export type AmazonMWSFeesReportConfig = ReportDataConfig;

export class AmazonMWSFeesReport extends ConnectorReport<AmazonMWSAccount, AmazonMWSFeesReportConfig> {
  type = 'fees';

  isLive = false;
  dataAvailabilityDescription = 'fees can fetch only 180 days back from today';
  dataAvailabilityDays = {start: 0, end: 179};
  maxReportDays = 180;
  isDateRangeExclusive = true;

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSFeesReportConfig) {
    const client = AmazonMWSAuth.getClient(account);

    const currentDate = new Date();
    if (dateRange.end >= currentDate) {
      dateRange.end.setDate(dateRange.end.getDate() - 1);
    }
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
    return this.buildData(res);
  }

  buildData(res: DataResponse): DataResponse {
    const processCharges = (item: any, data: any, report: any[]) => {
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
    };

    const processFees = (item: any, data: any, report: any[]) => {
      const feeArray = Array.isArray(item.ItemFeeList) ? item.ItemFeeList : [item.ItemFeeList];
      feeArray.forEach((e: any) => {
        if (e && e.FeeAmount.CurrencyAmount !== 0) {
          report.push({
            ...data,
            category: 'ItemFees',
            type: e.FeeType,
            amount: -e.FeeAmount.CurrencyAmount,
            currency: e.FeeAmount.CurrencyCode,
          });
        }
      });
    };

    const processPromotions = (item: any, data: any, report: any) => {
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
    };

    const report: any[] = [];

    res.filter(Boolean).forEach((order: any) => {
      const {PostedDate, AmazonOrderId} = order;

      // if one item in order it is an object. more - it is an array.
      const items = Array.isArray(order.ShipmentItemList) ? order.ShipmentItemList : [order.ShipmentItemList];

      items.forEach((item: any) => {
        const {OrderItemId, SellerSKU} = item;
        const data = {date: PostedDate, amazon_order_id: AmazonOrderId, OrderItemId, sku: SellerSKU};

        processCharges(item, data, report);
        processFees(item, data, report);
        processPromotions(item, data, report);
      });
    });

    return new DataResponse(report);
  }

  queries(account: AmazonMWSAccount) {
    return [{['account_id']: account.id}];
  }
}
