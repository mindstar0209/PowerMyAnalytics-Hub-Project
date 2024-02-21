import {BaseShopifyOrdersAndLineItemsReport} from './_baseOrdersAndLineItemsReport';
import {ShopifyAccount} from '../../../shopify.account';
import {vatNames} from '../constants';

export class ShopifyLineItemsReport extends BaseShopifyOrdersAndLineItemsReport {
  type = 'line_items';

  joins = {
    orders_dimensions: {isUnique: true, keys: ['order_id']},
    inventory: {isUnique: true, keys: ['product_id']},
    inventory_variations: {isUnique: true, keys: ['product_id', 'sku']},
  };
  parent = new BaseShopifyOrdersAndLineItemsReport();

  buildData(orders: any) {
    const report: any = [];
    orders.map((datum: any) => {
      let line_item_net_amount: number,
        discount: number,
        line_item_taxes,
        line_item_total_amount,
        fulfillmentStatus,
        line_item_id,
        requiresShipping;

      const allRefundLineItemsInDatum = datum.refunds
        .map((refundInfo: any) =>
          refundInfo.refund_line_items.map((re: any) => ({
            [re.line_item_id]: {
              ...re,
            },
          }))
        )
        .flat();
      datum.line_items.map((line: any) => {
        fulfillmentStatus = line.fulfillment_status;
        line_item_id = line.id;
        requiresShipping = line.requires_shipping;
        line_item_taxes = line.tax_lines.reduce(
          (sum: number, tax: any) => sum + Number(tax.price_set.shop_money.amount),
          0
        );

        // let vat: boolean;
        let vatRate = 0;
        if (line.tax_lines.length && vatNames.includes(line.tax_lines[0].title.toUpperCase())) {
          // vat = true;
          vatRate = line.tax_lines[0].rate;
        }
        discount = Number(
          line.discount_allocations?.reduce(
            (sum: number, discounts: any) => sum + Number(discounts.amount_set.shop_money.amount),
            0
          )
        );
        // TODO gift card
        line_item_total_amount = Number(line.price) - discount;
        line_item_net_amount = line_item_total_amount - line_item_taxes;
        discount = discount / (1 + vatRate);
        const line_item_gross_amount = line_item_total_amount - (line_item_taxes - discount);

        const {taxable, quantity, sku, title, vendor} = line;
        const product_id = line.product_id;

        // refund row
        const refundUnit = allRefundLineItemsInDatum.find((lr: any) => Number(Object.keys(lr)[0]) === Number(line.id));
        if (refundUnit) {
          const returns = -Number(refundUnit[line.id].subtotal);
          report.push({
            line_item_amount: refundUnit[line.id].line_item.price,
            line_item_id: line.id,
            line_item_return: returns,
            order_id: datum.refunds[0].order_id,
            date: datum.refunds[0].processed_at,
            line_item_net_amount: returns + Number(refundUnit[line.id].total_tax),
            line_item_total_amount: returns,
            product_id,
            sku,
            line_item_taxes: Number(refundUnit[line.id].total_tax),
          });
        }
        // line item row
        report.push({
          line_item_amount: Number(line.price),
          line_item_gross_amount,
          line_item_net_amount,
          line_item_total_amount,
          fulfillmentStatus,
          line_item_taxes,
          line_item_discount: -discount,
          taxable,
          quantity,
          order_id: datum.id,
          date: datum.processed_at,
          sku,
          line_item_id,
          requiresShipping,
          product_id,
          product: {
            title,
            vendor,
          },
        });
      });

      if (datum.shipping_lines.length) {
        let vatRate = 0;
        if (datum.shipping_lines[0].tax_lines[0] && vatNames.includes(datum.shipping_lines[0].tax_lines[0].title)) {
          vatRate = datum.shipping_lines[0].tax_lines[0].rate;
        }
        let line_item_shipping = Number(datum.shipping_lines[0]?.price_set.shop_money.amount) / (1 + vatRate);

        line_item_taxes = Number(datum.shipping_lines[0].tax_lines[0]?.price) || 0;
        let line_item_discount = Number(datum.shipping_lines[0]?.discounted_price_set.shop_money.amount);

        if (line_item_taxes === 0) {
          // free shipping
          line_item_total_amount = 0;
          line_item_discount = 0;
          line_item_shipping = 0;
        } else {
          line_item_total_amount = Number(line_item_shipping) + line_item_taxes;
        }

        // shipping row
        report.push({
          line_item_id: datum.shipping_lines[0].id,
          order_id: datum.id,
          line_item_total_amount,
          line_item_gross_amount: 0,
          line_item_net_amount: 0,
          date: datum.processed_at,
          orders: 1,
          line_item_shipping,
          line_item_discount,
          line_item_taxes,
          product_id: (1 + Math.random()) * 1000 * datum.id,
          sku: (1 + Math.random()) * 1000 * datum.id,
        });
      }
    });

    return report;
  }

  reportQueries(account: ShopifyAccount) {
    return super.queries(account);
  }
}
