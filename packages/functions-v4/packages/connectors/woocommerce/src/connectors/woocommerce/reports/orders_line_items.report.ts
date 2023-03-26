import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {WoocommerceAuth} from '../../../auth/woocommerce.auth';
import {pick} from 'lodash';

export type WoocommerceOrdersLineItemsReportConfig = ReportDataConfig;

export class WoocommerceOrdersLineItemsReport extends ConnectorReport<
  WoocommerceAccount,
  WoocommerceOrdersLineItemsReportConfig
> {
  type = 'orders_line_items';

  isDateRangeExclusive = true;

  async report(account: WoocommerceAccount, dateRange: DateRange, config: WoocommerceOrdersLineItemsReportConfig) {
    const client = WoocommerceAuth.getClient(account);

    //     let req, res, report;
    // const otherParams = {
    //   per_page: 100,
    //   page: config.page || 1,
    // };
    // // no live report live requests because it crash clients server
    // if (config.fields) {
    //     return new DataResponse([]);
    // }
    // switch (config.type) {
    //     case 'orders_line_items': // complex report of orders, orders_dimensions, line_items
    //     case 'orders':
    //     case 'orders_dimensions':
    //     case 'line_items':
    const req = await client.ordersAndLineItemsReport(dateRange, config.page);
    const res = req.data;
    const report: any = {};
    report.orders = res.map((datum: any) => {
      const orderData: any = pick(datum, [
        'date_created',
        'discount_total',
        'discount_tax',
        'shipping_total',
        'shipping_tax',
        'cart_tax',
        'total',
        'total_tax',
        'prices_include_tax',
      ]);
      orderData.date = datum.date_created;
      orderData.order_id = datum.id;
      orderData.total_refunds = datum.refunds
        .map((r: any) => r.total)
        .reduce((a: any, b: any) => Number(a) + Number(b), 0);
      orderData.quantity = datum.line_items
        .map((item: any) => item.quantity)
        .reduce((a: any, b: any) => Number(a) + Number(b), 0);
      return orderData;
    });
    report.orders_dimensions = res.map((datum: any) => {
      const orderDimensionsData: any = pick(datum, [
        'date_created',
        'date_modified',
        'order_key',
        'created_via',
        'currency',
        'status',
        'customer_id',
        'customer_ip_address',
        'customer_user_agent',
        'payment_method_title',
        'date_paid',
        'date_completed',
      ]);
      orderDimensionsData.date = datum.date_created;
      orderDimensionsData.order_id = datum.id;
      if (datum.billing) {
        orderDimensionsData.billing = {
          first_name: datum.billing.first_name,
          last_name: datum.billing.last_name,
          company: datum.billing.company,
          address_1: datum.billing.address_1,
          address_2: datum.billing.address_2,
          city: datum.billing.city,
          state: datum.billing.state,
          postcode: datum.billing.postcode,
          country: datum.billing.country,
          email: datum.billing.email,
          phone: datum.billing.phone,
        };
      }
      if (datum.shipping_lines.length > 0) {
        orderDimensionsData.shipping_method = datum.shipping_lines[0].method_title;
      }
      if (datum.shipping) {
        orderDimensionsData.shipping = {
          first_name: datum.shipping.first_name,
          last_name: datum.shipping.last_name,
          company: datum.shipping.company,
          address_1: datum.shipping.address_1,
          address_2: datum.shipping.address_2,
          city: datum.shipping.city,
          state: datum.shipping.state,
          postcode: datum.shipping.postcode,
          country: datum.shipping.country,
        };
      }
      const numberOfCoupons = datum.coupon_lines.length;
      if (numberOfCoupons > 0) {
        orderDimensionsData.coupon = datum.coupon_lines.map((coupon: any) => coupon.code).join(', ');
        orderDimensionsData.number_of_coupons = numberOfCoupons;
      }
      orderDimensionsData.ordered_by = datum.customer_id ? 'Customer' : 'Guest';
      return orderDimensionsData;
    });
    report.line_items = res
      .map((order: any) => {
        const date = order.date_created;
        const order_id = order.id;
        return order.line_items.map((line_item: any) => {
          const itemData: any = pick(line_item, [
            'product_id',
            'variation_id',
            'quantity',
            'subtotal_tax',
            'sku',
            'price',
            'subtotal',
          ]);
          itemData.date = date;
          itemData.order_id = order_id;
          itemData.line_item_id = line_item.id;
          itemData.line_item_name = line_item.name;
          itemData.line_item_total = line_item.total;
          itemData.line_item_total_tax = line_item.total_tax;
          return itemData;
        });
      })
      .reduce((a: any, b: any) => a.concat(b), []);
    return new DataResponse(report, req.extras, account.timezone);
  }

  queries(account: WoocommerceAccount) {
    // TODO
    /*
            if (this.configMainKey) {
            throw new Error('Queries must be overwritten when configMainKey is set');
        }
        const configs = [{ [this.mainKey]: account.id }];
        const tasks = {};
        this.reportTypes.forEach(t => (tasks[t] = configs));
        return tasks;
    */
    return [];
  }
}
