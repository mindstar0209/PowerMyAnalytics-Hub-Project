import {ShopifyAccount} from '../../../shopify.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {flatArray, mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';
import {ShopifyBaseReport, ShopifyBaseReportConfig} from './_base.report';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {ShopifyOrdersReport} from './orders.report';
import {ShopifyOrdersDimensionsReport} from './orders_dimensions.report';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';

export class ShopifyOrdersAndDimensionsReport extends ShopifyBaseReport {
  type = 'orders_and_dimensions';
  isCache = false;
  isOverrideDb = false;
  isDateRangeExclusive = true;
  maxReportDays = Infinity;

  children: ConnectorReport[] = [new ShopifyOrdersReport(), new ShopifyOrdersDimensionsReport()];

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyBaseReportConfig) {
    const client = ShopifyAuth.getClient(account);

    return client.createOrdersAndDimensionsBulkOperation(dateRange);
  }

  buildData(res: Generator) {
    return flatArray<any[]>(
      mapGenerator(res, (o: any) => {
        const date = o.processedAt;
        const orderId = this.extractId(o.id);
        delete o.id;

        o.channel = o.publication; // channel is deprecated. use publication instead.
        delete o.publication;

        const discountAmount = o.cartDiscountAmountSet ? Number(o.cartDiscountAmountSet.shopMoney.amount) : 0; // only order level discounts
        const totalDiscountAmount = o.totalDiscountsSet ? Number(o.totalDiscountsSet.shopMoney.amount) : 0; // #2129 order total discounts include line item level discounts
        const shippingAmount = o.totalShippingPriceSet ? Number(o.totalShippingPriceSet.shopMoney.amount) : 0;
        const totalAmount = o.totalPriceSet ? Number(o.totalPriceSet.shopMoney.amount) : 0;
        const taxAmount = o.totalTaxSet ? Number(o.totalTaxSet.shopMoney.amount) : 0;
        const receivedAmount = o.totalReceivedSet ? Number(o.totalReceivedSet.shopMoney.amount) : 0;
        const subtotalLineItemsQuantity = o.subtotalLineItemsQuantity;
        delete o.cartDiscountAmountSet;
        delete o.totalDiscountsSet;
        delete o.totalShippingPriceSet;
        delete o.totalPriceSet;
        delete o.totalTaxSet;
        delete o.totalReceivedSet;
        delete o.subtotalLineItemsQuantity;

        o.order_refund_created_at = undefined; // find latest refund date
        const refunds = o.refunds || [];
        refunds.forEach((r: any) => {
          o.order_refund_created_at = o.order_refund_created_at > r.createdAt ? o.order_refund_created_at : r.createdAt;
        });
        delete o.refunds;

        // order and customer tags #1879
        o.tags = (o.tags || []).join(', ');
        if (o.customer) {
          o.customer.tags = o.customer.tags ? o.customer.tags.join(', ') : null;
        }
        o.payment_method = (o.paymentGatewayNames || []).join(', ');
        delete o.paymentGatewayNames;

        o.is_returning_customer = o.customerJourneySummary ? o.customerJourneySummary.customerOrderIndex > 1 : false;

        // asking about better wat to get referrer source - https://community.shopify.com/c/Shopify-APIs-SDKs/Traffic-referrer-source-via-Shopify-Admin-API-GraphiQL/m-p/675954#M45914
        o.referrer_source = 'Direct';
        if (o.customerJourneySummary) {
          if (!o.customerJourneySummary.lastVisit) {
            // lastVisit is firstVisit if you only have firstVisit
            o.customerJourneySummary.lastVisit = o.customerJourneySummary.firstVisit;
          }
          o.referrer_source = o.customerJourneySummary.lastVisit
            ? o.customerJourneySummary.lastVisit.sourceType
              ? o.customerJourneySummary.lastVisit.sourceType
              : o.customerJourneySummary.lastVisit.source === 'direct'
              ? o.referrer_source
              : 'Unknown'
            : 'Unknown';
        }

        // customerJourney is deprecated, use customerJourneySummary, but keep the old name for not breaking reports
        o.customerJourney = o.customerJourneySummary;
        delete o.customerJourneySummary;

        const grossSales = totalAmount + totalDiscountAmount - taxAmount - shippingAmount;
        const netSales = grossSales - totalDiscountAmount;

        // Order row
        const d1: Dictionary = {
          orders: {
            date: date,
            order_id: orderId,
            entity_id: orderId, // required for define unique row, now that orders and refunds are in the same table.
            order_discount_amount: -discountAmount,
            order_total_discount_amount: -totalDiscountAmount,
            order_shipping_amount: shippingAmount,
            order_total_amount: totalAmount,
            order_tax_amount: taxAmount,
            order_refunded_amount: 0,
            order_gross_amount: grossSales,
            order_net_amount: netSales,
            order_received_amount: receivedAmount,
            subtotalLineItemsQuantity: subtotalLineItemsQuantity,
            orders: 1,
          },
          orders_dimensions: {
            date: date,
            order_id: orderId,
            ...o,
          },
        };

        const rows = [d1];
        // Return rows
        const buildReturn = (r: any, refundTotalAmount: number, refundNetSales: number, orderStatus?: string) => ({
          orders: {
            date: r.createdAt,
            order_id: orderId,
            entity_id: orderId + '_' + this.extractId(r.id),
            order_discount_amount: 0,
            order_total_discount_amount: 0,
            order_shipping_amount:
              orderStatus === 'unpaidPartialRefund' ? 0 : (shippingAmount / totalAmount) * refundTotalAmount,
            order_total_amount: refundTotalAmount,
            order_tax_amount: orderStatus === 'unpaidPartialRefund' ? 0 : (taxAmount / totalAmount) * refundTotalAmount,
            order_refunded_amount: -refundNetSales,
            order_gross_amount: 0,
            order_net_amount: -refundNetSales,
            orders: 0,
          },
        });

        if (refunds.length) {
          let refundTotalAmount, refundNetSales, orderStatus;
          if (refunds.length === 1 && Number(refunds[0].totalRefundedSet?.shopMoney.amount) === 0) {
            // add a refund row that resets the order row when there is only one refund and the amount is zero.
            refundTotalAmount = -(netSales + shippingAmount + taxAmount);
            refundNetSales = netSales;
            if (receivedAmount !== 0) {
              // dealing with unpaid partial refund order, the refund amount is zero, some of the items in the order was canceled.
              refundNetSales = netSales - receivedAmount + shippingAmount;
              refundTotalAmount = -refundNetSales;
              orderStatus = 'unpaidPartialRefund';
            }

            rows.push(buildReturn(refunds[0], refundTotalAmount, refundNetSales, orderStatus));
          } else {
            // when an order may have more than one refund, add a row for each refund, indicating the proportionate share.
            refunds.forEach((r: any) => {
              refundTotalAmount = r.totalRefundedSet ? r.totalRefundedSet.shopMoney.amount : 0;
              refundNetSales = (netSales / totalAmount) * refundTotalAmount;
              rows.push(buildReturn(r, -refundTotalAmount, refundNetSales));
            });
          }
        }

        return rows;
      })
    );
  }

  reportQueries(account: ShopifyAccount): Dictionary[] {
    return [];
  }
}
