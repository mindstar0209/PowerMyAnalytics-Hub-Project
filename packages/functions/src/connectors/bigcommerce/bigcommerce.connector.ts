import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {BigCommerceAccount, BigCommerceOAuthProvider} from './bigcommerce.oauth';
import {pick} from 'lodash';
import {Request} from 'express';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';
import {bigCommerceOrderStatuses} from './bigcommerce.config';
import {ReportFilters} from '../base/report/base.report';

export type BigCommerceType = 'orders' | 'customers' | 'inventory';

export interface BigCommerceReportDataConfig extends ReportDataConfig {
  type: BigCommerceType;
  page?: number;
  filter?: 'created' | 'modified';
}

export class BigCommerceConnector extends DataConnector<BigCommerceAccount, BigCommerceOAuthProvider> {
  mainKey = 'store_id';

  dateRangeInvariant = new Set<BigCommerceType>(['inventory']);
  dateRangeExclusive = new Set<BigCommerceType>(['orders']);
  noOverride = new Set<BigCommerceType>(['orders']); // do not delete by date range, replace by key. for updated entities.

  lifetimeReporting: any = {
    customers: ['date_created', ['customer_id']],
  };

  tablesJoin = {
    orders: {
      customers: {
        isUnique: true,
        keys: ['store_id', 'customer_id'],
      },
    },
  };

  dataStudioConfig = {
    appsScriptId: '1FDT7maZHA7xwbH5ObTZGYOqVfQqydHeOVTfA1kIBKySfYf4cHQqG1U-p',
    deploymentId: 'AKfycbwYXSH3pkYaxo6mLT5YGoTSZuD5_HbU7TNEOimK-T9yfWYYt9ntUX5wuptvDcK8_TY',
    templateId: '98683cb2-7890-4d86-98e8-925123278c15',
  };

  reportTypes: BigCommerceType[] = ['orders', 'customers', 'inventory'];

  constructor() {
    super('bigcommerce', new BigCommerceOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const currency = (req as any).accountSnapshot.get('currency');

      this.accountSchemaCurrency(schema, [currency]);
    }

    return schema;
  }

  async accountConfig(account: BigCommerceAccount): Promise<ConfigItem[]> {
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'status',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: [{label: '>> Completed and Pending (Recommended)', value: 'Completed,Pending'}].concat(
          bigCommerceOrderStatuses.map(s => ({label: readableName(s), value: s}))
        ),
      },
    ];
  }

  async reportData(
    account: BigCommerceAccount,
    dateRange: DateRange,
    config: BigCommerceReportDataConfig
  ): Promise<AsyncDataResponse> {
    if (config.fields) {
      return new DataResponse([]);
    }

    let req, res: any, report: any[];
    const otherParams: any = {
      limit: 250,
      page: config.page || 1,
    };

    switch (config.type) {
      case 'customers':
        req = await this.provider.request('/v3/customers', account.token, config.type, otherParams);
        res = req.data.data;

        report = res.map((datum: any) => {
          const customerData: any = pick(datum, [
            'email',
            'first_name',
            'last_name',
            'company',
            'phone',
            'date_modified',
            'date_created',
          ]);

          customerData.customer_id = datum.id;
          customerData.customer_full_name = datum.first_name + ' ' + datum.last_name;

          return customerData;
        });

        return new DataResponse(report, req.extras);
      case 'orders':
        req = await this.provider.request('/v2/orders', account.token, config.type, {
          ['min_date_' + config.filter]: dateRange.start.toISOString(),
          ['max_date_' + config.filter]: dateRange.end.toISOString(),
          ...otherParams,
        });

        res = req.data;
        report = res.map((datum: any) => {
          const orderData: any = pick(datum, [
            'cart_id',
            'status',
            'subtotal_tax',
            'shipping_cost_tax',
            'payment_status',
            'store_credit_amount',
            'currency_code',
            'is_email_opt_in',
            'customer_id',
            'customer_message',
            'discount_amount',
            'ip_address',
            'items_shipped',
            'order_is_digital',
            'payment_method',
            'refunded_amount',
            'shipping_cost_ex_tax',
            'shipping_cost_inc_tax',
            'staff_notes',
            'subtotal_ex_tax',
            'subtotal_inc_tax',
            'total_ex_tax',
            'total_inc_tax',
          ]);

          // formatting the date fields from a RFC format
          orderData.date_created = new Date(datum.date_created).toISOString();
          orderData.date_modified = new Date(datum.date_modified).toISOString();
          orderData.date_shipped = datum.date_shipped ? new Date(datum.date_shipped).toISOString() : null;

          orderData.date = orderData.date_created;
          orderData.order_id = datum.id;

          if (datum.billing_address) {
            orderData.country = datum.billing_address.country;
            orderData.country_iso2 = datum.billing_address.country_iso2;
          }

          return orderData;
        });

        return new DataResponse(report, req.extras);
      case 'inventory':
        req = await this.provider.request('/v3/catalog/products', account.token, config.type, otherParams);
        res = req.data.data;

        report = res.map((datum: any) => {
          const productData: any = pick(datum, [
            'name',
            'type',
            'sku',
            'description',
            'price',
            'cost_price',
            'retail_price',
            'sale_price',
            'is_free_shipping',
            'availability',
            'condition',
            'view_count',
            'gtin',
            'mpn',
            'reviews_rating_sum',
            'reviews_count',
            'total_sold',
            'date_modified',
          ]);

          productData.product_id = datum.id;
          productData.stock_quantity = datum.inventory_level;
          return productData;
        });

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }

  reportTypeFilter(type: BigCommerceType, config: any): ReportFilters | null {
    if (type !== 'orders') {
      return null;
    } else {
      // config could be an array (Sheets) or a string (DS)
      const status = Array.isArray(config.status) ? config.status.join(',') : config.status;
      if (!status) {
        return null;
      }
      const statuses = new Set(status.split(','));
      return {
        behaviorIncludeExclude: 'include',
        behaviorAndOr: 'and',
        conditions: [
          {
            field: 'status',
            operator: 'in',
            value: [...statuses],
          },
        ],
      };
    }
  }

  queries(account: BigCommerceAccount) {
    const tasks = super.queries(account);
    tasks['orders'] = [
      {[this.mainKey]: account.id, filter: 'created'},
      {[this.mainKey]: account.id, filter: 'modified'},
    ];

    return tasks;
  }
}
