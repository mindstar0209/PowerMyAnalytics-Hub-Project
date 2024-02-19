import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyBaseReportConfig} from './_base.report';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {vatNames} from '../constants';

export class ShopifyOrdersReport extends ConnectorReport {
  type = 'orders';
  isOverrideDb = false;
  isDateRangeExclusive = true;
  maxReportDays = Infinity;
  isLive = false; // no live reports because of the bulk operations limit (only 1 at time)

  joins = {orders_dimensions: {isUnique: true, keys: ['order_id']}};

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyBaseReportConfig): Promise<DataResponse> {
    const client = ShopifyAuth.getClient(account);

    const orders = await client.ordersRequest(dateRange);

    const report: any = [];
    orders.map((datum: any) => {
      const onlyGiftCards = datum.line_items.every((li: any) => li.gift_card === true);
      if (onlyGiftCards) {
        report.push({
          date: datum.processed_at.substring(0, 19),
          order_id: datum.id,
          entity_id: datum.id,
          order_discount_amount: 0,
          order_total_discount_amount: 0,
          order_shipping_amount: 0,
          order_total_tip_received: 0,
          order_total_amount: 0,
          order_tax_amount: 0,
          order_refunded_amount: 0,
          order_gross_amount: 0,
          order_net_amount: 0,
          orders: 0,
        });
      } else {
        let vat: boolean,
          vatRate = 0;
        if (
          datum.taxes_included &&
          datum.tax_lines.length &&
          vatNames.includes(datum.tax_lines[0].title.toUpperCase())
        ) {
          vat = true;
          vatRate = datum.tax_lines[0].rate;
        }
        const discountAmount = datum.discount_codes.lenght ? Number(datum.discount_codes[0].amount) : 0; // only order level discounts
        let totalDiscountAmount = datum.total_discounts_set
          ? Number(datum.total_discounts_set.shop_money.amount) // In the UI the discount shown without the VAT value
          : 0; // #2129 order total discounts include line item level discounts
        let shippingAmount = datum.total_shipping_price_set
          ? Number(datum.total_shipping_price_set.shop_money.amount)
          : 0;
        const taxAmount = Number(datum.total_tax_set.shop_money.amount);
        const totalTipReceived = Number(datum.total_tip_received);
        let totalAmount = Number(datum.total_price_set.shop_money.amount) - totalTipReceived;
        const someGiftCards = datum.line_items.some((li: any) => li.gift_card === true);
        if (someGiftCards) {
          const giftCardAmount = datum.line_items
            .filter((li: any) => li.gift_card === true)
            .reduce((total: number, item: any) => total + Number(item.price_set.shop_money.amount), 0);
          totalAmount -= giftCardAmount;
        }
        const subtotalLineItemsQuantity = datum.line_items
          .filter((li: any) => li.gift_card === false)
          .reduce((total: number, item: any) => total + item.quantity, 0);

        let shippingTaxAmount = 0;
        let shippingDiscountAmount = 0;
        datum.shipping_lines.forEach((sl: any) => {
          sl.tax_lines.forEach((tl: any) => {
            shippingTaxAmount += vat ? Number(tl.price_set.shop_money.amount) : 0;
          });
          sl.discount_allocations.forEach((da: any) => {
            shippingDiscountAmount += Number(da.amount_set.shop_money.amount);
          });
        });
        shippingAmount = shippingAmount - shippingTaxAmount - shippingDiscountAmount;
        totalDiscountAmount = (totalDiscountAmount - shippingDiscountAmount) / (1 + vatRate);

        const grossSales = totalAmount + totalDiscountAmount - taxAmount - shippingAmount;
        const netSales = grossSales - totalDiscountAmount;

        // Order row
        report.push({
          date: datum.processed_at.substring(0, 19),
          order_id: datum.id,
          entity_id: datum.id, // required for define unique row, now that orders and refunds are in the same table.
          order_discount_amount: -discountAmount,
          order_total_discount_amount: -totalDiscountAmount,
          order_shipping_amount: shippingAmount,
          order_total_tip_received: totalTipReceived,
          order_total_amount: totalAmount,
          order_tax_amount: taxAmount,
          order_refunded_amount: 0,
          order_gross_amount: grossSales,
          order_net_amount: netSales,
          subtotalLineItemsQuantity: subtotalLineItemsQuantity,
          orders: 1,
        });

        // Return rows
        if (datum.refunds?.length) {
          let refundTotalAmount,
            itemsRefunds,
            refundTax,
            refundNetSales,
            refundShipping = 0;
          datum.refunds.forEach((r: any) => {
            itemsRefunds = r.refund_line_items
              .map((i: any) => i.subtotal_set.shop_money.amount)
              .reduce((a: string, b: string) => Number(a) + Number(b), 0);
            refundTax = r.refund_line_items
              .map((i: any) => i.total_tax_set.shop_money.amount)
              .reduce((a: string, b: string) => Number(a) + Number(b), 0);
            itemsRefunds -= vat ? refundTax : 0;

            const refundsOrderAdjustments: any = {refund_discrepancy: 0, shipping_refund: 0};
            let shippingTaxRefunds = 0;
            r.order_adjustments.map((oa: any) => {
              refundsOrderAdjustments[oa.kind] += Number(oa.amount_set.shop_money.amount);
              shippingTaxRefunds += oa.tax_amount_set ? Number(oa.tax_amount_set.shop_money.amount) : 0;
            });
            refundShipping = refundsOrderAdjustments['shipping_refund'];
            refundTax -= shippingTaxRefunds;

            refundNetSales = itemsRefunds - refundsOrderAdjustments['refund_discrepancy'];
            refundTotalAmount = refundNetSales + refundTax - refundShipping; // refundShipping have negative sign

            report.push({
              date: r.created_at.substring(0, 19),
              order_id: datum.id,
              entity_id: datum.id + '_' + r.id,
              order_discount_amount: 0,
              order_total_discount_amount: 0,
              order_shipping_amount: refundShipping,
              order_total_tip_received: 0,
              order_total_amount: -refundTotalAmount,
              order_tax_amount: -refundTax,
              order_refunded_amount: -refundNetSales,
              order_gross_amount: 0,
              order_net_amount: -refundNetSales,
              orders: 0,
            });
          });
        }
      }
    });
    return new DataResponse(report, []);
  }

  queries(account: ShopifyAccount) {
    return [{shop_id: account.id}];
  }
}
