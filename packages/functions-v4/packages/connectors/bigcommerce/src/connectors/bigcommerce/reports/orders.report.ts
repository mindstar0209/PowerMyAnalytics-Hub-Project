import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';
import {pick} from 'lodash';

export interface BigCommerceOrdersReportConfig extends ReportDataConfig {
  type: 'orders';
  page?: number;
  filter?: 'created' | 'modified';
}

export class BigCommerceOrdersReport extends ConnectorReport<BigCommerceAccount, BigCommerceOrdersReportConfig> {
  type = 'orders';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  isDateRangeExclusive = true;

  joins = {customers: {isUnique: true, keys: ['store_id', 'customer_id']}};

  async report(account: BigCommerceAccount, dateRange: DateRange, config: BigCommerceOrdersReportConfig) {
    const client = BigCommerceAuth.getClient(account);

    // no idea why, but we want to be bug compatible with the old connector
    if (config.fields) {
      return new DataResponse([]);
    }
    if (config.type !== 'orders') {
      return new DataResponse([]);
    }
    // let req, res: any, report: any[];
    const otherParams: any = {
      limit: 250,
      page: config.page || 1,
    };

    const request = await client.ordersReport(config.type, {
      ['min_date_' + config.filter]: dateRange.start.toISOString(),
      ['max_date_' + config.filter]: dateRange.end.toISOString(),
      ...otherParams,
    });
    const res = request.data.data;
    const report = res.map((datum: any) => {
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
        'date_created',
        'date_modified',
        'date_shipped',
      ]);

      orderData.date = datum.date_created;
      orderData.order_id = datum.id;

      if (datum.billing_address) {
        orderData.country = datum.billing_address.country;
        orderData.country_iso2 = datum.billing_address.country_iso2;
      }

      return orderData;
    });

    // TODO
    /*
            if (config.fields) {
            return new DataResponse([]);
        }
        let req, res, report;
        const otherParams = {
            limit: 250,
            page: config.page || 1,
        };
        switch (config.type) {
            case 'customers':
                req = await this.provider.request('/v3/customers', account.token, config.type, otherParams);
                res = req.data.data;
                report = res.map((datum) => {
                    const customerData = (0, lodash_1.pick)(datum, [
                        'email',
                        'first_name',
                        'last_name',
                        'company',
                        'phone',
                        'date_modified',
                        'date_created',
                    ]);
                    customerData.date = datum.date_created;
                    customerData.customer_id = datum.id;
                    customerData.customer_full_name = datum.first_name + ' ' + datum.last_name;
                    return customerData;
                });
                return new DataResponse(report, req.extras);
            case 'orders':
                req = await this.provider.request('/v2/orders', account.token, config.type, Object.assign({ ['min_date_' + config.filter]: dateRange.start.toISOString(), ['max_date_' + config.filter]: dateRange.end.toISOString() }, otherParams));
                res = req.data;
                report = res.map((datum) => {
                    const orderData = (0, lodash_1.pick)(datum, [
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
                        'date_created',
                        'date_modified',
                        'date_shipped',
                    ]);
                    orderData.date = datum.date_created;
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
                report = res.map((datum) => {
                    const productData = (0, lodash_1.pick)(datum, [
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
    */
    return new DataResponse(report, report.extras).tz(account.timezone);
  }

  queries(account: BigCommerceAccount) {
    // TODO
    /*
            const tasks = super.queries(account);
        tasks['orders'] = [
            { [this.mainKey]: account.id, filter: 'created' },
            { [this.mainKey]: account.id, filter: 'modified' },
        ];
        return tasks;
    */
    return [];
  }
}
