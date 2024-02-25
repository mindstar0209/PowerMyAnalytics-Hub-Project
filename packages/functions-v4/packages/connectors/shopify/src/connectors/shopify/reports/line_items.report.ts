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
        line_item_taxes: number,
        line_item_total_amount: number,
        fulfillmentStatus,
        line_item_id,
        requiresShipping;
      const onlyGiftCards = datum.line_items.every((li: any) => li.gift_card === true);

      datum.line_items.map((line: any) => {
        const {taxable, quantity, sku, title, vendor} = line;
        const product_id = line.product_id;
        fulfillmentStatus = line.fulfillment_status;
        line_item_id = line.id;
        requiresShipping = line.requires_shipping;

        if (onlyGiftCards) {
          report.push({
            line_item_amount: 0,
            line_item_gross_amount: 0,
            line_item_net_amount: 0,
            line_item_total_amount: 0,
            fulfillmentStatus,
            line_item_taxes: 0,
            line_item_discount: 0,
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
        } else {
          requiresShipping = line.requires_shipping;
          line_item_taxes = line.tax_lines.reduce(
            (sum: number, tax: any) => sum + Number(tax.price_set.shop_money.amount),
            0
          );

          // let vat: boolean;
          let vatRate = 0;
          if (
            datum.taxes_included &&
            line.tax_lines.length &&
            vatNames.includes(line.tax_lines[0].title.toUpperCase())
          ) {
            // vat = true;
            vatRate = line.tax_lines[0].rate;
          }
          discount = Number(
            line.discount_allocations?.reduce(
              (sum: number, discounts: any) => sum + Number(discounts.amount_set.shop_money.amount),
              0
            )
          );
          line_item_total_amount = Number(line.price_set.shop_money.amount) - discount;
          line_item_net_amount = line_item_total_amount - line_item_taxes;
          discount = discount / (1 + vatRate);
          const line_item_gross_amount = line_item_total_amount - line_item_taxes + discount;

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
        }
      });

      if (onlyGiftCards) {
        report.push({
          line_item_id: datum.shipping_lines[0].id,
          order_id: datum.id,
          line_item_total_amount: 0,
          line_item_gross_amount: 0,
          line_item_net_amount: 0,
          date: datum.processed_at,
          orders: 1,
          line_item_shipping: 0,
          line_item_discount: 0,
          line_item_taxes: 0,
          // TODO how to set those values null
          product_id: (1 + Math.random()) * 1000 * datum.id,
          sku: (1 + Math.random()) * 1000 * datum.id,
        });
      } else {
        // refund row
        datum.refunds.map((refundInfo: any) =>
          refundInfo.refund_line_items.map((rl: any) => {
            const returns = -Number(rl.subtotal_set.shop_money.amount);
            const taxReturn = Number(rl.total_tax_set.shop_money.amount);

            report.push({
              line_item_amount: rl.line_item.price_set.shop_money.amount,
              line_item_id: rl.id,
              line_item_return: returns,
              order_id: datum.refunds[0].order_id,
              date: datum.refunds[0].processed_at,
              line_item_net_amount: returns + taxReturn,
              line_item_total_amount: returns,
              product_id: rl.line_item.product_id,
              sku: rl.line_item.sku,
              line_item_taxes: -taxReturn,
            });
          })
        );

        if (datum.shipping_lines.length) {
          let vatRate = 0;
          if (
            datum.shipping_lines[0].tax_lines[0] &&
            vatNames.includes(datum.shipping_lines[0].tax_lines[0].title.toUpperCase())
          ) {
            vatRate = datum.shipping_lines[0].tax_lines[0].rate;
          }
          let line_item_shipping = Number(datum.shipping_lines[0]?.price_set.shop_money.amount) / (1 + vatRate);
          line_item_taxes = Number(datum.shipping_lines[0].tax_lines[0]?.price) || 0;
          const line_item_discount = 0;
          if (datum.estimated_taxes) {
            // free shipping
            line_item_total_amount = 0;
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
            // TODO how to set those values null
            product_id: (1 + Math.random()) * 1000 * datum.id,
            sku: (1 + Math.random()) * 1000 * datum.id,
          });

          if (
            datum.refunds[0] &&
            datum.refunds[0].order_adjustments &&
            datum.refunds[0].order_adjustments[0] &&
            datum.refunds[0].order_adjustments[0].kind === 'shipping_refund'
          ) {
            report.push({
              line_item_id: datum.shipping_lines[0].id,
              order_id: datum.id,
              line_item_total_amount: -line_item_total_amount,
              line_item_gross_amount: 0,
              line_item_net_amount: 0,
              date: datum.processed_at,
              orders: 1,
              line_item_shipping: -line_item_shipping,
              line_item_discount,
              line_item_taxes,
              // TODO how to set those values null
              product_id: (1 + Math.random()) * 1000 * datum.id,
              sku: (1 + Math.random()) * 1000 * datum.id,
            });
          }
        }
      }
    });

    return report;
  }

  reportQueries(account: ShopifyAccount) {
    return super.queries(account);
  }
}
