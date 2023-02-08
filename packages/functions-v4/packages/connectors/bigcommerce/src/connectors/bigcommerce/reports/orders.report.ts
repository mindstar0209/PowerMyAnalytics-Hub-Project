import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';
import {pick} from 'lodash';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {orderStatusReportFilter} from '@pma-functions/connectors-shipstation/src/connectors/shipstation/config/shipstation.config';

export interface BigCommerceOrdersReportConfig extends ReportDataConfig {
  type: 'orders';
  page?: number;
  filter?: 'created' | 'modified';
}

export class BigCommerceOrdersReport extends ConnectorReport<BigCommerceAccount, BigCommerceOrdersReportConfig> {
  type = 'orders';

  mainKey = 'store_id';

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

    const otherParams: any = {
      limit: 250,
      page: config.page || 1,
    };

    const request = await client.ordersReport(config.type, {
      ['min_date_' + config.filter]: dateRange.start.toISOString(),
      ['max_date_' + config.filter]: dateRange.end.toISOString(),
      ...otherParams,
    });
    const res = request.data;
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

    return new DataResponse(report, report.extras).tz(account.timezone);
  }

  queries(account: BigCommerceAccount): Dictionary[] {
    return [
      {[this.mainKey]: account.id, filter: 'created'},
      {[this.mainKey]: account.id, filter: 'modified'},
    ];
  }

  filters(config: any) {
    return orderStatusReportFilter(config.orderStaus);
  }
}
