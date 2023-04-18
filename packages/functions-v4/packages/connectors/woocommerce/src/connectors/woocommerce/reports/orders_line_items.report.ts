import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {WooCommerceAuth} from '../../../auth/woocommerce.auth';
import {pick} from 'lodash';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export type WooCommerceOrdersLineItemsReportConfig = ReportDataConfig;

export class WooCommerceOrdersLineItemsReport extends ConnectorReport<
  WooCommerceAccount,
  WooCommerceOrdersLineItemsReportConfig
> {
  type = 'orders_line_items';

  isDateRangeExclusive = true;

  isCache = false;
  isLive = false; // no live report live requests because it crash clients server
  isOverrideDb = false; // do not delete by date range, replace by key. for updated entities.

  async report(
    account: WooCommerceAccount,
    dateRange: DateRange,
    config: WooCommerceOrdersLineItemsReportConfig
  ): Promise<DataResponse<{orders: any; orders_dimensions: any; line_items: any}>> {
    const client = WooCommerceAuth.getClient(account);

    const otherParams: any = {
      per_page: 100,
      page: config.page || 1,
    };

    const report = await client.ordersAndLineItemsReport({
      after: dateRange.start.toISOString(),
      before: dateRange.end.toISOString(),
      ...otherParams,
    });

    const orders: any[] = [];
    const orders_dimensions: any[] = [];
    const line_items: any[] = [];

    for (const datum of report.data) {
      //  TODO: build as in shareasale progress report e.g without seperated methods
      orders.push(this.buildDataOrders(datum));

      orders_dimensions.push(this.buildDataOrdersDimensions(datum));

      line_items.push(this.buildDataLineItems(datum));
    }

    return new DataResponse(
      {
        orders,
        orders_dimensions,
        line_items,
      },
      report.extras
    );
  }

  private buildDataOrders(datum: any) {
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
      .reduce((a: string, b: string) => Number(a) + Number(b), 0);

    orderData.quantity = datum.line_items
      .map((item: any) => item.quantity)
      .reduce((a: string, b: string) => Number(a) + Number(b), 0);

    return orderData;
  }

  private buildDataOrdersDimensions(datum: any) {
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

    if (datum.shipping_lines.length) {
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
  }

  private buildDataLineItems(datum: any) {
    const date = datum.date_created;
    const order_id = datum.id;
    let lineItems = {};

    for (const line_item of datum.line_items) {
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

      lineItems = Object.assign(lineItems, itemData);
    }
    return lineItems;
  }

  queries(account: WooCommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }

  reportQueries(account: WooCommerceAccount): Dictionary[] {
    return [];
  }
}
