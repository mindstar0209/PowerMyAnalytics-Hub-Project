import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {WoocommerceOrdersLineItemsReport} from './orders_line_items.report';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export type WoocommerceOrdersReportConfig = ReportDataConfig;

export class WoocommerceOrdersReport extends WoocommerceOrdersLineItemsReport {
  type = 'orders';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  isDateRangeExclusive = true;

  joins = {orders_dimensions: {canUseQuery: true, isUnique: true, keys: ['order_id', 'siteId']}};

  async report(account: WoocommerceAccount, dateRange: DateRange, config: WoocommerceOrdersReportConfig) {
    const orders = await super.report(account, dateRange, config);

    return new DataResponse(orders.data.orders, orders.extras);

    //   // const client = WoocommerceAuth.getClient(account);
    //
    //   // TODO
    //   /*
    //           let req, res, report;
    //       const otherParams = {
    //           per_page: 100,
    //           page: config.page || 1,
    //       };
    //       // no live report live requests because it crash clients server
    //       if (config.fields) {
    //           return new DataResponse([]);
    //       }
    //       switch (config.type) {
    //           case 'orders_line_items': // complex report of orders, orders_dimensions, line_items
    //           case 'orders':
    //           case 'orders_dimensions':
    //           case 'line_items':
    //               req = await this.provider.request('orders', account.token, Object.assign({ after: dateRange.start.toISOString(), before: dateRange.end.toISOString() }, otherParams));
    //               res = req.data;
    //               report = {};
    //               report.orders = res.map((datum) => {
    //                   const orderData = (0, lodash_1.pick)(datum, [
    //                       'date_created',
    //                       'discount_total',
    //                       'discount_tax',
    //                       'shipping_total',
    //                       'shipping_tax',
    //                       'cart_tax',
    //                       'total',
    //                       'total_tax',
    //                       'prices_include_tax',
    //                   ]);
    //                   orderData.date = datum.date_created;
    //                   orderData.order_id = datum.id;
    //                   orderData.total_refunds = datum.refunds
    //                       .map((r) => r.total)
    //                       .reduce((a, b) => Number(a) + Number(b), 0);
    //                   orderData.quantity = datum.line_items
    //                       .map((item) => item.quantity)
    //                       .reduce((a, b) => Number(a) + Number(b), 0);
    //                   return orderData;
    //               });
    //               report.orders_dimensions = res.map((datum) => {
    //                   const orderDimensionsData = (0, lodash_1.pick)(datum, [
    //                       'date_created',
    //                       'date_modified',
    //                       'order_key',
    //                       'created_via',
    //                       'currency',
    //                       'status',
    //                       'customer_id',
    //                       'customer_ip_address',
    //                       'customer_user_agent',
    //                       'payment_method_title',
    //                       'date_paid',
    //                       'date_completed',
    //                   ]);
    //                   orderDimensionsData.date = datum.date_created;
    //                   orderDimensionsData.order_id = datum.id;
    //                   if (datum.billing) {
    //                       orderDimensionsData.billing = {
    //                           first_name: datum.billing.first_name,
    //                           last_name: datum.billing.last_name,
    //                           company: datum.billing.company,
    //                           address_1: datum.billing.address_1,
    //                           address_2: datum.billing.address_2,
    //                           city: datum.billing.city,
    //                           state: datum.billing.state,
    //                           postcode: datum.billing.postcode,
    //                           country: datum.billing.country,
    //                           email: datum.billing.email,
    //                           phone: datum.billing.phone,
    //                       };
    //                   }
    //                   if (datum.shipping_lines.length > 0) {
    //                       orderDimensionsData.shipping_method = datum.shipping_lines[0].method_title;
    //                   }
    //                   if (datum.shipping) {
    //                       orderDimensionsData.shipping = {
    //                           first_name: datum.shipping.first_name,
    //                           last_name: datum.shipping.last_name,
    //                           company: datum.shipping.company,
    //                           address_1: datum.shipping.address_1,
    //                           address_2: datum.shipping.address_2,
    //                           city: datum.shipping.city,
    //                           state: datum.shipping.state,
    //                           postcode: datum.shipping.postcode,
    //                           country: datum.shipping.country,
    //                       };
    //                   }
    //                   const numberOfCoupons = datum.coupon_lines.length;
    //                   if (numberOfCoupons > 0) {
    //                       orderDimensionsData.coupon = datum.coupon_lines.map((coupon) => coupon.code).join(', ');
    //                       orderDimensionsData.number_of_coupons = numberOfCoupons;
    //                   }
    //                   orderDimensionsData.ordered_by = datum.customer_id ? 'Customer' : 'Guest';
    //                   return orderDimensionsData;
    //               });
    //               report.line_items = res
    //                   .map((order) => {
    //                   const date = order.date_created;
    //                   const order_id = order.id;
    //                   return order.line_items.map((line_item) => {
    //                       const itemData = (0, lodash_1.pick)(line_item, [
    //                           'product_id',
    //                           'variation_id',
    //                           'quantity',
    //                           'subtotal_tax',
    //                           'sku',
    //                           'price',
    //                           'subtotal',
    //                       ]);
    //                       itemData.date = date;
    //                       itemData.order_id = order_id;
    //                       itemData.line_item_id = line_item.id;
    //                       itemData.line_item_name = line_item.name;
    //                       itemData.line_item_total = line_item.total;
    //                       itemData.line_item_total_tax = line_item.total_tax;
    //                       return itemData;
    //                   });
    //               })
    //                   .reduce((a, b) => a.concat(b), []);
    //               return new DataResponse(report, req.extras, account.timezone);
    //           case 'customers':
    //               req = await this.provider.request('customers', account.token, otherParams);
    //               res = req.data;
    //               report = res.map((datum) => {
    //                   const customerData = (0, lodash_1.pick)(datum, [
    //                       'date_created',
    //                       'date_modified',
    //                       'email',
    //                       'first_name',
    //                       'last_name',
    //                       'username',
    //                       'is_paying_customer',
    //                   ]);
    //                   customerData.date = customerData.date_created;
    //                   customerData.customer_id = datum.id;
    //                   customerData.customer_full_name = datum.first_name + ' ' + datum.last_name;
    //                   return customerData;
    //               });
    //               return new DataResponse(report, req.extras, account.timezone);
    //           case 'inventory':
    //               req = await this.provider.request('products', account.token, otherParams);
    //               res = req.data;
    //               report = res.map((datum) => {
    //                   const productData = (0, lodash_1.pick)(datum, [
    //                       'slug',
    //                       'permalink',
    //                       'date_created',
    //                       'date_modified',
    //                       'type',
    //                       'short_description',
    //                       'sku',
    //                       'price',
    //                       'regular_price',
    //                       'sale_price',
    //                       'total_sales',
    //                       'stock_quantity',
    //                       'stock_status',
    //                   ]);
    //                   productData.product_id = datum.id;
    //                   productData.product_name = datum.name;
    //                   productData.product_status = datum.status;
    //                   if (datum.images.length > 0) {
    //                       productData.image = datum.images[0].src;
    //                   }
    //                   if (datum.tags.length > 0) {
    //                       productData.tags = datum.tags.map((tag) => tag.name).join(', ');
    //                   }
    //                   if (datum.categories.length > 0) {
    //                       productData.categories = datum.categories.map((category) => category.name).join(', ');
    //                       productData.categoriesIds = datum.categories.map((category) => category.id).join(', ');
    //                   }
    //                   return productData;
    //               });
    //               return new DataResponse(report, req.extras, account.timezone);
    //           default:
    //               throw new Error('Must supply type');
    //       }
    //   */
    //   return new DataResponse([], []).tz(account.timezone);
    // }
  }

  queries(account: WoocommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }
}
