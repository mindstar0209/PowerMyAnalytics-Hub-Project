import {MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {WooCommerceAccount, WooCommerceOAuthProvider} from './woocommerce.oauth';
import {pick} from 'lodash';
import {ConfigItem} from '../../../../shared/types/connector';
import {ReportFilter} from '../../../../shared/types/filter/filter';
import {wooCommerceOrderStatuses} from './woocommerce.config';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';

type WooCommerceType = 'orders_line_items' | 'orders' | 'orders_dimensions' | 'line_items' | 'customers' | 'inventory';

export interface WooCommerceReportDataConfig extends ReportDataConfig {
  type: WooCommerceType;
  page?: number;
}

export class WooCommerceConnector extends MigratedDataConnector<WooCommerceAccount, WooCommerceOAuthProvider> {
  mainKey = 'siteId';
  firstCronDays = 90;
  isCurrencySupported = true;

  lifetimeReporting: any = {
    customers: ['date_created', ['customer_id']],
  };

  childTables = {
    orders_line_items: ['orders', 'orders_dimensions', 'line_items'],
  };

  dateRangeSensitive = {customers: Infinity};
  dateRangeInvariant = new Set<WooCommerceType>(['inventory']);
  dateRangeExclusive = new Set<WooCommerceType>(['orders_line_items', 'orders', 'orders_dimensions', 'line_items']);

  tablesPriority: WooCommerceType[] = ['orders'];

  tablesJoin = {
    orders: {
      orders_dimensions: {
        canUseQuery: true,
        isUnique: true,
        keys: ['order_id', 'siteId'],
        extra: {
          customers: {
            isUnique: true,
            keys: ['customer_id', 'siteId'],
          },
        },
      },
    },
    orders_dimensions: {
      customers: {
        isUnique: true,
        keys: ['customer_id', 'siteId'],
      },
    },
    line_items: {
      orders_dimensions: {
        canUseQuery: true,
        isUnique: true,
        keys: ['order_id', 'siteId'],
        extra: {
          customers: {
            isUnique: true,
            keys: ['customer_id', 'siteId'],
          },
        },
      },
      inventory: {
        isUnique: true,
        keys: ['product_id', 'siteId'],
      },
    },
  };

  dataStudioConfig = {
    appsScriptId: '1b3eIrVopNzgppIzG-9TJs2VVBqK9cZgUPprANy836fPosBpmBZAbK3zZ',
    deploymentId: 'AKfycbzSGZZ_OwKVjuYevnhuJfZRALT-xTImgS5NyvMv_iFbKmsQj1IXZjZOYdvJeVwycwk',
    templateId: '48dee510-2b5f-4a45-b361-a6c3bbeef13b',
  };

  reportTypes: WooCommerceType[] = [
    'orders_line_items',
    'orders',
    'orders_dimensions',
    'line_items',
    'customers',
    'inventory',
  ];

  constructor() {
    super('woocommerce', new WooCommerceOAuthProvider());
    this.init();
  }

  async accountConfig(account: WooCommerceAccount): Promise<ConfigItem[]> {
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'status',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: [
          {label: '>> Completed, Pending and Processing (Recommended)', value: 'completed,pending,processing'},
        ].concat(wooCommerceOrderStatuses.map(s => ({label: readableName(s), value: s}))),
      },
    ];
  }

  async reportData(
    account: WooCommerceAccount,
    dateRange: DateRange,
    config: WooCommerceReportDataConfig
  ): Promise<AsyncDataResponse> {
    let req: DataResponse, res: any, report: any;
    const otherParams: any = {
      per_page: 100,
      page: config.page || 1,
    };

    // no live report live requests because it crash clients server
    if (config.fields) {
      return new DataResponse([]);
    }

    switch (config.type) {
      case 'orders_line_items': // complex report of orders, orders_dimensions, line_items
      case 'orders':
      case 'orders_dimensions':
      case 'line_items':
        req = await this.provider.request('orders', account.token, {
          after: dateRange.start.toISOString(),
          before: dateRange.end.toISOString(),
          ...otherParams,
        });
        res = req.data;

        report = {};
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
            .reduce((a: string, b: string) => Number(a) + Number(b), 0);

          orderData.quantity = datum.line_items
            .map((item: any) => item.quantity)
            .reduce((a: string, b: string) => Number(a) + Number(b), 0);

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
          .reduce((a: any[], b: any[]) => a.concat(b), []);

        return new DataResponse(report, req.extras, account.timezone);
      case 'customers':
        req = await this.provider.request('customers', account.token, otherParams);
        res = req.data;

        report = res.map((datum: any) => {
          const customerData: any = pick(datum, [
            'date_created',
            'date_modified',
            'email',
            'first_name',
            'last_name',
            'username',
            'is_paying_customer',
            'role',
          ]);
          customerData.date = customerData.date_created;

          customerData.customer_id = datum.id;
          customerData.customer_full_name = datum.first_name + ' ' + datum.last_name;

          return customerData;
        });

        return new DataResponse(report, req.extras, account.timezone);
      case 'inventory':
        req = await this.provider.request('products', account.token, otherParams);
        res = req.data;

        report = res.map((datum: any) => {
          const productData: any = pick(datum, [
            'slug',
            'permalink',
            'date_created',
            'date_modified',
            'type',
            'short_description',
            'sku',
            'price',
            'regular_price',
            'sale_price',
            'total_sales',
            'stock_quantity',
            'stock_status',
          ]);

          productData.product_id = datum.id;
          productData.product_name = datum.name;

          productData.product_status = datum.status;

          if (datum.images.length > 0) {
            productData.image = datum.images[0].src;
          }

          if (datum.tags.length > 0) {
            productData.tags = datum.tags.map((tag: any) => tag.name).join(', ');
          }

          if (datum.categories.length > 0) {
            productData.categories = datum.categories.map((category: any) => category.name).join(', ');
            productData.categoriesIds = datum.categories.map((category: any) => category.id).join(', ');
          }

          return productData;
        });

        return new DataResponse(report, req.extras, account.timezone);
      default:
        throw new Error('Must supply type');
    }
  }

  reportTypeFilter(type: WooCommerceType, config: any): ReportFilter | null {
    // config could be an array (Sheets) or a string (DS)
    const status = Array.isArray(config.status) ? config.status.join(',') : config.status;
    if (!status) {
      return null;
    }

    const statuses = new Set(status.split(','));
    const orderTypeFilter: ReportFilter = {
      conditionGroups: [
        {
          includeExclude: 'include',
          conditions: [
            {
              field: 'status',
              operator: 'in',
              value: [...statuses],
            },
          ],
        },
      ],
    };

    switch (type) {
      case 'orders':
      case 'line_items':
        return orderTypeFilter;
    }

    return null;
  }
}
