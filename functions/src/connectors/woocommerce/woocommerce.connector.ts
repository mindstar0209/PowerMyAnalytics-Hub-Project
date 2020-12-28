import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {WooCommerceAccount, WooCommerceOAuthProvider} from './woocommerce.oauth';
import {pick} from 'lodash';

type WooCommerceType = 'orders_line_items' | 'orders' | 'line_items' | 'customers' | 'inventory';

export interface WooCommerceReportDataConfig extends ReportDataConfig {
  type: WooCommerceType;
  page?: number;
}

export class WooCommerceConnector extends DataConnector<WooCommerceAccount, WooCommerceOAuthProvider> {
  mainKey = 'siteId';
  firstCronDays = 90;

  lifetimeReporting: any = {
    customers: ['date_created', ['customer_id']]
  };

  childTables = {
    orders_line_items: ['orders', 'line_items']
  };

  dateRangeSensitive = {customers: Infinity};
  dateRangeInvariant = new Set<WooCommerceType>(['inventory']);
  dateRangeExclusive = new Set<WooCommerceType>(['orders_line_items', 'orders', 'line_items']);

  tablesPriority: WooCommerceType[] = ['orders'];

  tablesJoin = {
    orders: {
      customers: {
        keys: ['customer_id']
      }
    },
    line_items: {
      orders: {
        keys: ['order_id'],
        extra: {
          customer: {
            keys: ['customer_id']
          }
        }
      },
      inventory: {
        keys: ['product_id']
      }
    }
  };

  dataStudioConfig = {
    appsScriptId: '1b3eIrVopNzgppIzG-9TJs2VVBqK9cZgUPprANy836fPosBpmBZAbK3zZ',
    deploymentId: 'AKfycbzSGZZ_OwKVjuYevnhuJfZRALT-xTImgS5NyvMv_iFbKmsQj1IXZjZOYdvJeVwycwk',
    templateId: '48dee510-2b5f-4a45-b361-a6c3bbeef13b'
  };

  reportTypes: WooCommerceType[] = ['orders_line_items', 'orders', 'line_items', 'customers', 'inventory'];

  constructor() {
    super('woocommerce', new WooCommerceOAuthProvider());
  }

  async reportData(account: WooCommerceAccount, dateRange: DateRange, config: WooCommerceReportDataConfig): Promise<AsyncDataResponse> {
    let req: DataResponse, res: any, report: any;
    const otherParams: any = {
      per_page: 100,
      page: config.page || 1
    };

    switch (config.type) {
      case 'orders_line_items':
      case 'orders':
      case 'line_items':
        req = await this.provider.request('orders', account.token, {
          after: dateRange.start.toISOString(),
          before: dateRange.end.toISOString(),
          ...otherParams
        });
        res = req.data;

        report = {};
        report.orders = res.map((datum: any) => {
          const orderData: any = pick(datum, [
            'order_key', 'created_via', 'status', 'currency', 'date_created', 'date_modified', 'discount_total',
            'discount_tax', 'shipping_total', 'shipping_tax', 'cart_tax', 'total', 'total_tax', 'prices_include_tax',
            'customer_id', 'customer_ip_address', 'customer_user_agent', 'billing', 'shipping', 'payment_method_title',
            'date_paid', 'date_completed'
          ]);

          orderData.date = datum.date_created;
          orderData.order_id = datum.id;

          orderData.total_refunds = datum.refunds.map((r: any) => r.total).reduce((a: string, b: string) => Number(a) + Number(b), 0);

          if (datum.shipping_lines.length > 0) {
            orderData.shipping_method = datum.shipping_lines[0].method_title;
          }

          const numberOfCoupons = datum.coupon_lines.length;
          if (numberOfCoupons > 0) {
            orderData.coupon = datum.coupon_lines.map((coupon: any) => coupon.code).join(', ');
            orderData.number_of_coupons = numberOfCoupons;
          }

          const isCustomer = Boolean(datum.customer_id);
          orderData.ordered_by_customer = isCustomer;
          orderData.ordered_by_guest = !isCustomer;

          return orderData;
        });

        report.line_items = res.map((order: any) => {
          const date = order.date_created;
          const order_id = order.id;
          return order.line_items.map((line_item: any) => {
            const itemData: any = pick(line_item, [
              'product_id', 'variation_id', 'quantity', 'subtotal', 'subtotal_tax', 'total',
              'total_tax', 'sku', 'price'
            ]);

            itemData.date = date;
            itemData.order_id = order_id;

            itemData.line_item_id = line_item.id;
            itemData.line_item_name = line_item.name;

            return itemData;
          });
        }).reduce((a: any[], b: any[]) => a.concat(b), []);

        return new DataResponse(report, req.extras);
      case 'customers':
        req = await this.provider.request('customers', account.token, otherParams);
        res = req.data;

        report = res.map((datum: any) => {
          const customerData: any = pick(datum, [
            'date_created', 'date_modified', 'email', 'first_name', 'last_name', 'username', 'is_paying_customer'
          ]);
          customerData.date = customerData.date_created;

          customerData.customer_id = datum.id;
          customerData.customer_full_name = datum.first_name + ' ' + datum.last_name;

          return customerData;
        });

        return new DataResponse(report, req.extras);
      case 'inventory':
        req = await this.provider.request('products', account.token, otherParams);
        res = req.data;

        report = res.map((datum: any) => {
          const productData: any = pick(datum, [
            'slug', 'permalink', 'date_created', 'date_modified', 'type', 'status', 'short_description',
            'sku', 'price', 'regular_price', 'sale_price', 'total_sales', 'stock_quantity', 'stock_status'
          ]);

          productData.product_id = datum.id;
          productData.product_name = datum.name;

          if (datum.images.length > 0) {
            productData.image = datum.images[0].src;
          }

          if (datum.tags.length > 0) {
            productData.tags = datum.tags.map((tag: any) => tag.name).join(', ');
          }
          if (datum.categories.length > 0) {
            productData.categories = datum.categories.map((category: any) => category.name).join(', ');
          }

          return productData;
        });

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }
}
