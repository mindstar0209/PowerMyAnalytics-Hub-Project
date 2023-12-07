import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {StripeAccount, StripeOAuthProvider} from './stripe.oauth';

type StripeType = 'balance' | 'transactions' | 'charges' | 'customers' | 'subscriptions';

export interface StripeReportDataConfig extends ReportDataConfig {
  type: StripeType;
  page?: any;
}

export class StripeConnector extends DataConnector<StripeAccount, StripeOAuthProvider, StripeReportDataConfig> {
  // TODO make firstCronDays per table so we can backfill only customers - issue #1225

  lifetimeReporting: any = {
    balance: ['date', [this.mainKey, 'balance_type', 'currency']],
  };

  dateRangeExclusive = new Set<StripeType>(['transactions', 'charges', 'customers']);

  tablesJoin = {
    charges: {
      transactions: {
        isUnique: true,
        keys: ['charge_id'],
      },
      customers: {
        isUnique: true,
        keys: ['customer_id'],
      },
    },
    subscriptions: {
      customers: {
        isUnique: true,
        keys: ['customer_id'],
      },
    },
  };

  dataStudioConfig = {
    appsScriptId: '1Xuf6eQA8Un0qOPcyUe01O-55Okyy7SaKwv9WmuEKvkd9WOX1za_b_l7t',
    deploymentId: 'AKfycbxX8s8cVwirRM58LPjPfZV8GFeuqwYyWb1PPkjs_1uIoJovOayiH21w48U-P-IPz4JU',
    templateId: '5187ff4a-8358-49d1-8181-dac5c15a7147',
  };

  reportTypes: StripeType[] = ['balance', 'transactions', 'charges', 'customers', 'subscriptions'];
  tablesPriority = ['customers'];

  constructor() {
    super('stripe', new StripeOAuthProvider());
    this.init();
  }

  async reportData(
    account: StripeAccount,
    dateRange: DateRange,
    config: StripeReportDataConfig
  ): Promise<DataResponse> {
    const {start, end} = dateRange;

    const today = new Date();

    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'balance':
        // https://stripe.com/docs/api/balance
        req = await this.provider.requestReport(account.token, 'balance', 'retrieve');
        res = req.data;

        delete res.object;
        delete res.livemode;

        report = [];

        // for each balance types
        ['available', 'instant_available', 'pending', 'connect_reserve'].forEach(key => {
          if (key in res) {
            res[key].forEach((datum: any) => {
              datum.amount = datum.amount / 100; // amount is in cent

              if (datum.source_types) {
                // amount is in cent
                Object.keys(datum.source_types).forEach(k => (datum.source_types[k] = datum.source_types[k] / 100));
              }

              const currency = datum.currency.toUpperCase();
              delete datum.currency;

              report.push({
                date: today,
                balance_type: key, // available/pending/connect_reserved - add filter in the template (as currency filter)
                balance: datum,
                currency, // make currency common field for all reports - use it on template currency filter
              });
            });
          }
        });

        return new DataResponse(report);
      case 'transactions':
        // https://stripe.com/docs/api/balance_transactions/list
        req = await this.provider.requestReport(account.token, 'balanceTransactions', 'list', {
          limit: 100,
          created: {
            gte: Math.floor(start.getTime() / 1000),
            lte: Math.floor(end.getTime() / 1000),
          },
          ...config.page,
        });
        res = req.data;

        report = [];
        res.data.forEach((datum: any) =>
          report.push({
            date: new Date(datum.created * 1000), // Unix epoch
            transaction: {
              id: datum.id,

              available_on_date: new Date(datum.available_on * 1000), // Unix epoch

              description: datum.description,
              status: datum.status,
              type: datum.reporting_category, // add filter to the template

              amount: datum.amount / 100,
              fee: datum.fee / 100,
              net: datum.net / 100,
            },

            currency: datum.currency.toUpperCase(), // make currency common field for all reports - use it on template currency filter
            [`${datum.reporting_category}_id`]: datum.source, // for future join
          })
        );

        return new DataResponse(report, req.extras, account.timezone);
      case 'charges':
        // https://stripe.com/docs/api/charges/list
        req = await this.provider.requestReport(account.token, 'charges', 'list', {
          limit: 100,
          created: {
            gte: Math.floor(start.getTime() / 1000),
            lte: Math.floor(end.getTime() / 1000),
          },
          ...config.page,
        });
        res = req.data;

        report = [];
        res.data.forEach((datum: any) =>
          report.push({
            date: new Date(datum.created * 1000), // Unix epoch
            charge: {
              id: datum.id,

              status: datum.status,
              billing: datum.billing_details,

              // booleans for filtering
              is_paid: datum.paid,
              is_disputed: datum.disputed,
              is_refunded: datum.refunded,
              is_fraud: Boolean(datum.fraud_details.stripe_report), // TODO use for "High risk payments", maybe this is a wrong way to use it

              statement_descriptor: datum.statement_descriptor, // #2683
            },
            customer_id: datum.customer, // for join, use for "Spend per customer"
            balance_transaction: datum.balance_transaction,
          })
        );

        return new DataResponse(report, req.extras, account.timezone);
      case 'customers':
        // https://stripe.com/docs/api/customers/list
        req = await this.provider.requestReport(account.token, 'customers', 'list', {
          limit: 100,
          created: {
            gte: Math.floor(start.getTime() / 1000),
            lte: Math.floor(end.getTime() / 1000),
          },
          ...config.page,
        });
        res = req.data;

        report = [];
        res.data.forEach((datum: any) =>
          report.push({
            date: new Date(datum.created * 1000), // Unix epoch
            customer: {
              id: datum.id,

              name: datum.name,
              email: datum.email,
              invoice_prefix: datum.invoice_prefix,
              description: datum.description,
            },
          })
        );

        return new DataResponse(report, req.extras, account.timezone);
      case 'subscriptions':
        // https://stripe.com/docs/api/subscriptions/list
        req = await this.provider.requestReport(account.token, 'subscriptions', 'list', {
          limit: 100,
          created: {
            gte: Math.floor(start.getTime() / 1000),
            lte: Math.floor(end.getTime() / 1000),
          },
          ...config.page,
        });
        res = req.data;

        report = [];
        res.data.forEach((datum: any) =>
          report.push({
            date: new Date(datum.created * 1000), // Unix epoch
            subscription: {
              subscription_id: datum.id,
              customer_id: datum.customer,
              description: datum.description,
              plan: datum.plan.id,
              product: datum.plan.product, // TODO find a way to display product name currently it is id
              quantity: datum.quantity,
              interval: datum.plan.interval,
              amount: datum.plan.amount,
              status: datum.status,
              created: new Date(datum.created * 1000), // Unix epoch
              // start: '', // TODO find a way to display start date
              start_date: new Date(datum.start_date * 1000), // Unix epoch
              current_period_start: new Date(datum.current_period_start * 1000), // Unix epoch
              current_period_end: new Date(datum.current_period_end * 1000), // Unix epoch
              trial_start: new Date(datum.trial_start * 1000), // Unix epoch - TODO Might be null
              trial_end: new Date(datum.trial_end * 1000), // Unix epoch - TODO Might be null
              application_fee_percent: datum.application_fee_percent,
              // coupon: '', // TODO find a way to display coupon name currently not available in this report
              // tax_percent: datum.tax_percent, // TODO find a way to display tax percent currently not available in this report
              canceled_at: new Date(datum.canceled_at * 1000), // Unix epoch
              cancel_at_period_end: datum.cancel_at_period_end,
              ended_at: new Date(datum.ended_at * 1000), // Unix epoch - TODO Might be null
              // exclusive_tax_rates: '', // TODO find a way to display tax rates currently not available in this report
              // inclusive_tax_rates: '', // TODO find a way to display tax rates currently not available in this report
              invoice_id: datum.metadata.invoice_id || null, // might not exist
              invoice_name: datum.metadata.invoice_name || null, // might not exist
              created_by: datum.metadata.created_by || null, // might not exist
              receipt_id: datum.metadata.receipt_id || null, // might not exist
            },
          })
        );
        return new DataResponse(report, req.extras, account.timezone);
      default:
        throw new Error('Must supply type');
    }
  }
}
