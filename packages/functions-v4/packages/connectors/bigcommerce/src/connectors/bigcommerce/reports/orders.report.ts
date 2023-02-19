import {DateRange} from '@pma/shared/interfaces/date-range';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';
import {pick} from 'lodash';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {orderStatusReportFilter} from '@pma-functions/connectors-shipstation/src/connectors/shipstation/config/shipstation.config';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export interface BigCommerceOrdersReportConfig extends ReportDataConfig {
  page?: number;
  filter: 'created' | 'modified';
  status?: string[];
}

export class BigCommerceOrdersReport extends ConnectorReport<BigCommerceAccount, BigCommerceOrdersReportConfig> {
  type = 'orders';

  isOverrideDb = false; // Should override data from database by date range?
  isLive = false; // do not delete by date range, replace by key. for updated entities.
  isDateRangeExclusive = true;

  joins = {
    customers: {
      isUnique: true,
      keys: ['store_id', 'customer_id'],
    },
  };

  async report(account: BigCommerceAccount, dateRange: DateRange, config: BigCommerceOrdersReportConfig) {
    const client = BigCommerceAuth.getClient(account);

    // no data for this report
    if (!config.page) {
      return new DataResponse([]);
    }

    const orders = await client.ordersReport(dateRange, config.page, config.filter);

    // TODO: @Fiodor explain why use map on response, instead of reading .data.map
    return orders.map((datum: any) => {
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
  }

  queries(account: BigCommerceAccount): Dictionary[] {
    return [
      {store_id: account.id, filter: 'created'},
      {store_id: account.id, filter: 'modified'},
    ];
  }

  reportQueries(account: BigCommerceAccount): Dictionary[] {
    return [{store_id: account.id}];
  }

  filters(config: any) {
    return orderStatusReportFilter(config.status);
  }
}
