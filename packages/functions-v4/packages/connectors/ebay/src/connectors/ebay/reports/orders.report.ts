import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {EbayAccount} from '../../../ebay.account';
import {EbayAuth} from '../../../auth/ebay.auth';
import {dayTime} from '@pma/shared/utils/date/date';

export type EbayOrdersReportConfig = ReportDataConfig;

export class EbayOrdersReport extends ConnectorReport<EbayAccount, EbayOrdersReportConfig> {
  type = 'orders';
  PDTTimezone = 'America/Los_Angeles'; // issue #2361 - all dates must be converted to PDT timezone.

  dataAvailabilityDescription = ''; // TODO remove if default

  //TODO apply time zone on start
  dataAvailabilityDays: DateRange<number> = {
    start: 0,
    end: 89,
  };

  async report(account: EbayAccount, dateRange: DateRange, config: EbayOrdersReportConfig) {
    const client = EbayAuth.getClient(account);

    const today = new Date();
    const latest = new Date(new Date().toLocaleString('en-US', {timeZone: this.PDTTimezone})); // 'today' in eBay timezone
    const earliest = new Date(today.getTime() - 89 * dayTime);
    if (dateRange.start < earliest) {
      dateRange.start = earliest;
    }
    // because of error: 'Neither the start date nor the end date can be in the future'
    if (dateRange.end > latest) {
      dateRange.end = latest;
    }
    if (dateRange.start > dateRange.end) {
      return new DataResponse([]);
    }
    const orders = await client.ordersReport(dateRange, config.page);

    const report: any[] = [];
    orders.map((order: any) => {
      order.cancelStatus = order.cancelStatus.cancelState;
      delete order.pricingSummary;
      delete order.paymentSummary;
      delete order.fulfillmentHrefs;

      const shipTo = order.fulfillmentStartInstructions.find((f: any) => f.fulfillmentInstructionsType === 'SHIP_TO');
      order.buyer = shipTo ? shipTo.shippingStep.shipTo : null;
      delete order.fulfillmentStartInstructions;

      order.lineItems.forEach((item: any) => {
        const tax =
          order.ebayCollectAndRemitTax && item.ebayCollectAndRemitTaxes
            ? item.ebayCollectAndRemitTaxes
                .map((t: any) => Number(t.amount.value))
                .reduce((a: number, b: number) => a + b, 0)
            : 0;
        report.push({
          date: order.creationDate.substring(0, 10),
          line_item_id: item.lineItemId,
          legacy_item_id: item.legacyItemId,
          item_name: item.title,
          sku: item.sku,
          quantity: item.quantity,
          lineItemCost: item.lineItemCost,
          total: item.total,
          deliveryCost: item.deliveryCost,
          tax,
          ...order,
        });
      });
    });
    report.forEach(item => delete item.lineItems);

    return new DataResponse(report, orders.extras).tz(this.PDTTimezone);
  }

  queries(account: EbayAccount) {
    return [{ebayId: account.id}];
  }
}
