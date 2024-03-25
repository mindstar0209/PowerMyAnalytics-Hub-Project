import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyBaseReportConfig} from './_base.report';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {vatNames} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class BaseShopifyOrdersAndLineItemsReport extends ConnectorReport {
  type = 'base_orders_and_line_items';

  isOverrideDb = false;
  isDateRangeExclusive = true;
  maxReportDays = Infinity;
  isCache = false;

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyBaseReportConfig): Promise<DataResponse> {
    const client = ShopifyAuth.getClient(account);

    const ordersAndLineItems = await client.ordersAndLineItemsRequest(dateRange, config?.page);

    const orders: any = [];
    const line_items: any = [];
    ordersAndLineItems.data.map((datum: any) => {
      const date = datum.processed_at.substring(0, 19);
      const order_id = datum.id;
      const onlyGiftCards = datum.line_items.every((li: any) => li.gift_card === true);
      if (onlyGiftCards) {
        orders.push({
          date,
          order_id,
          entity_id: order_id,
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
        orders.push({
          date,
          order_id,
          entity_id: order_id, // required for define unique row, now that orders and refunds are in the same table.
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

            orders.push({
              date: r.created_at.substring(0, 19),
              order_id,
              entity_id: order_id + '_' + r.id,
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

      // line items report
      let line_item_total_amount;
      datum.line_items.map((line: any) => {
        const {taxable, quantity, sku, title, vendor} = line;
        const product_id = line.product_id;

        if (line.name === 'Tip' || line.title === 'Tip') {
          return; // Skip further processing for 'Tip' line
        }
        if (line.gift_card) {
          line_items.push({
            date,
            order_id,
            line_item_id: line.id,
            line_item_amount: Number(line.price_set.shop_money.amount),
            line_item_gross_amount: 0,
            line_item_net_amount: 0,
            line_item_total_amount: 0,
            line_item_taxes: 0,
            line_item_discount: 0,
            fulfillmentStatus: line.fulfillment_status,
            taxable,
            quantity,
            requiresShipping: line.requires_shipping,
            product_id,
            product: {
              title,
              vendor,
            },
          });
        } else {
          const line_item_taxes = line.tax_lines.reduce(
            (sum: number, tax: any) => sum + Number(tax.price_set.shop_money.amount),
            0
          );

          let discount = Number(
            line.discount_allocations?.reduce(
              (sum: number, discounts: any) => sum + Number(discounts.amount_set.shop_money.amount),
              0
            )
          );
          line_item_total_amount =
            Number(line.price_set.shop_money.amount) * line.quantity - discount + line_item_taxes;
          let vatRate = 0;
          if (
            datum.taxes_included &&
            line.tax_lines.length &&
            vatNames.includes(line.tax_lines[0].title.toUpperCase())
          ) {
            line_item_total_amount -= line_item_taxes;
            vatRate = line.tax_lines[0].rate;
          }
          discount = discount / (1 + vatRate);

          const line_item_gross_amount = line_item_total_amount - line_item_taxes + discount;
          const line_item_net_amount = line_item_total_amount - line_item_taxes;

          // line item rows
          line_items.push({
            date,
            order_id,
            line_item_id: line.id,
            line_item_amount: Number(line.price_set.shop_money.amount),
            line_item_gross_amount,
            line_item_net_amount,
            line_item_total_amount,
            line_item_taxes,
            line_item_discount: -discount,
            fulfillmentStatus: line.fulfillment_status,
            taxable,
            quantity,
            sku,
            requiresShipping: line.requires_shipping,
            product_id,
            product: {
              title,
              vendor,
            },
          });
        }
      });

      // Item refund rows
      datum.refunds.map((refund: any) => {
        refund.refund_line_items.map((rl: any) => {
          let returns = -Number(rl.subtotal_set.shop_money.amount);
          const taxReturn = -Number(rl.total_tax_set.shop_money.amount);
          if (rl.line_item.tax_lines.length && vatNames.includes(rl.line_item.tax_lines[0].title.toUpperCase())) {
            returns -= taxReturn;
          }
          line_items.push({
            date: refund.processed_at.substring(0, 19),
            order_id: refund.order_id,
            line_item_id: rl.id,
            line_item_amount: rl.line_item.price_set.shop_money.amount,
            line_item_return: returns,
            line_item_gross_amount: 0,
            line_item_net_amount: returns,
            line_item_total_amount: returns + taxReturn,
            line_item_taxes: taxReturn,
            quantity: -rl.quantity,
            product_id: rl.line_item.product_id,
            sku: rl.line_item.sku,
          });
        });

        let refundsOrderAdjustments = 0;
        refund.order_adjustments.forEach((oa: any) => {
          if (oa.kind === 'refund_discrepancy') {
            refundsOrderAdjustments += Number(oa.amount_set.shop_money.amount);
          }
        });

        if (refundsOrderAdjustments) {
          line_items.push({
            date: refund.processed_at.substring(0, 19),
            order_id: refund.order_id,
            line_item_id: refund.id,
            line_item_amount: 0,
            line_item_gross_amount: 0,
            line_item_return: refundsOrderAdjustments,
            line_item_net_amount: refundsOrderAdjustments,
            line_item_total_amount: refundsOrderAdjustments,
            line_item_taxes: 0,
            product_id: refund.id + refund.order_id,
            sku: refund.id + refund.order_id,
          });
        }
      });

      if (datum.shipping_lines.length) {
        let vatRate = 0;
        if (
          datum.shipping_lines[0].tax_lines[0] &&
          vatNames.includes(datum.shipping_lines[0].tax_lines[0].title.toUpperCase())
        ) {
          vatRate = datum.shipping_lines[0].tax_lines[0].rate;
        }
        let line_item_shipping = Number(datum.shipping_lines[0]?.price_set.shop_money.amount) / (1 + vatRate);

        let lineItemShippingTaxes = 0;
        datum.shipping_lines.forEach((sl: any) => {
          sl.tax_lines.forEach((tl: any) => {
            lineItemShippingTaxes += Number(tl.price_set.shop_money.amount);
          });
        });

        if (datum.estimated_taxes) {
          // free shipping
          line_item_total_amount = 0;
          line_item_shipping = 0;
        } else {
          line_item_total_amount = line_item_shipping + lineItemShippingTaxes;
        }

        // shipping row
        let line_item_id = datum.shipping_lines[0].id;
        line_items.push({
          date,
          order_id,
          line_item_id: datum.shipping_lines[0].id,
          line_item_total_amount,
          line_item_gross_amount: 0,
          line_item_net_amount: 0,
          orders: 1,
          line_item_shipping,
          line_item_discount: 0,
          line_item_taxes: lineItemShippingTaxes,
          product_id: datum.id + line_item_id,
          sku: datum.id + line_item_id,
        });

        datum.refunds.forEach((refund: any) => {
          let totalShippingRefundAmount = 0;
          refund.order_adjustments.forEach((orderAdj: any) => {
            if (orderAdj.kind === 'shipping_refund') {
              totalShippingRefundAmount += Number(orderAdj.amount_set.shop_money.amount);
              line_item_id = orderAdj.id;
            }
          });

          if (totalShippingRefundAmount) {
            line_items.push({
              date: refund.processed_at.substring(0, 19),
              order_id,
              line_item_id,
              line_item_total_amount: totalShippingRefundAmount - lineItemShippingTaxes,
              line_item_gross_amount: 0,
              line_item_net_amount: 0,
              orders: 0,
              line_item_shipping: totalShippingRefundAmount,
              line_item_discount: 0,
              line_item_taxes: -lineItemShippingTaxes,
              product_id: datum.id + line_item_id,
              sku: datum.id + line_item_id,
            });
          }
        });
      }
    });

    return new DataResponse(
      {
        orders,
        line_items,
      },
      ordersAndLineItems.extras
    );
  }

  queries(account: ShopifyAccount) {
    return [{shop_id: account.id}];
  }

  reportQueries(account: ShopifyAccount): Dictionary[] {
    return [];
  }
}
