import {BaseShopifyOrdersAndLineItemsReport} from './_baseOrdersAndLineItemsReport';
import {ShopifyAccount} from '../../../shopify.account';

export class ShopifyLineItemsReport extends BaseShopifyOrdersAndLineItemsReport {
  type = 'line_items';

  joins = {
    orders_dimensions: {isUnique: true, keys: ['order_id']},
    inventory: {isUnique: true, keys: ['product_id']},
    inventory_variations: {isUnique: true, keys: ['product_id', 'sku']},
  };
  parent = new BaseShopifyOrdersAndLineItemsReport();

  buildData(lineItems: any) {
    const report: any = [];
    lineItems.map((datum: any) => {
      let line_item_net_amount: number,
        discount: number,
        line_item_taxes,
        line_item_total_amount,
        fulfillmentStatus,
        line_item_id,
        requiresShipping;

      datum.line_items.map((line: any) => {
        fulfillmentStatus = line.fulfillment_status;
        line_item_id = line.id;
        requiresShipping = line.requires_shipping;

        const line_item_gross_amount = Number(line.price) * line.quantity;
        line_item_taxes = line.tax_lines.reduce((sum: number, tax: any) => sum + Number(tax.price), 0);
        discount = Number(line.discount_allocations[0]?.amount) || 0;
        line_item_net_amount = line_item_gross_amount - discount;
        line_item_total_amount = line_item_net_amount + line_item_taxes;

        const {taxable, quantity, sku, title, vendor} = line;
        const product_id = line.product_id;

        // refund Unit
        if (
          datum.refunds &&
          datum.refunds.length > 0 &&
          datum.refunds[0].refund_line_items &&
          datum.refunds[0].refund_line_items.length > 0 &&
          Number(datum.refunds[0].refund_line_items[0].line_item_id) === Number(line.id)
        ) {
          const returns = -Number(datum.refunds[0].refund_line_items[0].subtotal);

          report.push({
            line_item_amount: datum.refunds[0].refund_line_items[0].line_item.price,
            line_item_id: line.id,
            line_item_return: returns,
            order_id: datum.refunds[0].order_id,
            date: datum.refunds[0].processed_at,
            line_item_net_amount: returns,
            line_item_total_amount: returns - Number(datum.refunds[0].refund_line_items[0].total_tax),
            product_id,
            sku,
          });
        } else {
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
        }
      });

      // shipping unit
      if (datum.shipping_lines.length) {
        const line_item_shipping = Number(datum.shipping_lines[0]?.price_set.shop_money.amount);
        line_item_taxes = datum.shipping_lines[0].tax_lines[0].price;

        if (line_item_shipping === 0) {
          // free shipping
          line_item_total_amount = 0;
        } else {
          line_item_total_amount = Number(line_item_shipping) + Number(line_item_taxes);
        }

        report.push({
          line_item_id: datum.shipping_lines[0].id,
          order_id: datum.id,
          line_item_total_amount,
          line_item_gross_amount: 0,
          line_item_net_amount: 0,
          date: datum.processed_at,
          orders: 1,
          line_item_shipping,
          product_id: 1, // ask snir
          sku: 1, // ask snir
        });
      }
    });

    return report;
  }

  reportQueries(account: ShopifyAccount) {
    return super.queries(account);
  }
}
