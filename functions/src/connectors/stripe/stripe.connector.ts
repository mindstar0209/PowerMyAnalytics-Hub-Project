import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {StripeAccount, StripeOAuthProvider} from './stripe.oauth';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';

type StripeType = 'balance' | 'transactions' | 'charges' | 'customers';

export interface StripeReportDataConfig extends ReportDataConfig {
  type: StripeType;
  page?: any;
}

export class StripeConnector extends DataConnector<StripeAccount, StripeOAuthProvider, StripeReportDataConfig> {
  // TODO make firstCronDays per table so we can backfill only customers - issue #1225

  lifetimeReporting: any = {
    balance: ['date', [this.mainKey, 'balance_type']]
  };

  dateRangeExclusive = new Set<StripeType>(['transactions', 'charges', 'customers']);

  tablesJoin = {
    charges: {
      transactions: {
        keys: ['charge_id']
      },
      customers: {
        keys: ['customer_id']
      }
    }
  };

  dataStudioConfig = {
    appsScriptId: '1Xuf6eQA8Un0qOPcyUe01O-55Okyy7SaKwv9WmuEKvkd9WOX1za_b_l7t',
    deploymentId: 'AKfycbxX8s8cVwirRM58LPjPfZV8GFeuqwYyWb1PPkjs_1uIoJovOayiH21w48U-P-IPz4JU',
    templateId: 'bedbbaad-36fd-4a71-84f9-0ec9f482fa85' // TODO
  };

  reportTypes: StripeType[] = ['balance', 'transactions', 'charges', 'customers'];

  constructor() {
    super('stripe', new StripeOAuthProvider());
  }

  // generate null rows for dates that not in the report
  generateNullRows(report: any[], dateRange: DateRange) {
    const dates = splitDateRange(dateRange, 1).map(d => d.start.toISOString().substr(0, 10));
    const reportDates = new Set(report.map((datum: any) => datum.date.toISOString().substr(0, 10)));

    dates.forEach((date: any) => {
      if (!reportDates.has(date)) {
        report.push({date})
      }
    });

    return report;
  }

  async reportData(account: StripeAccount, dateRange: DateRange, config: StripeReportDataConfig): Promise<DataResponse> {
    const {start, end} = dateRange;

    const today = new Date();

    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'balance':
        // https://stripe.com/docs/api/balance
        req = await this.provider.requestReport(account.token, 'balance', 'retrieve');
        res = req.data as any;

        delete res.object;
        delete res.livemode;

        report = [];
        Object.keys(res).map(key => {
          res[key].forEach((datum: any) => {
            datum.amount = datum.amount / 100; // amount is in cent

            if (datum.source_types) { // amount is in cent
              Object.keys(datum.source_types).forEach(k => datum.source_types[k] = datum.source_types[k] / 100)
            }

            const currency = datum.currency.toUpperCase();
            delete datum.currency;

            report.push({
              date: today,
              balance_type: key, // available/pending/connect_reserved - add filter in the template (as currency filter)
              balance: datum,
              currency // make currency common field for all reports - use it on template currency filter
            });
          })
        });

        return new DataResponse(report);
      case 'transactions':
        // https://stripe.com/docs/api/balance_transactions/list
        req = await this.provider.requestReport(account.token, 'balanceTransactions', 'list', {
          limit: 100,
          created: {
            gte: Math.floor(start.getTime() / 1000),
            lte: Math.floor(end.getTime() / 1000)
          },
          ...config.page
        });
        res = req.data as any;

        report = [];
        res.data.forEach((datum: any) => report.push({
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
          [`${datum.reporting_category}_id`]: datum.source // for future join
        }));

        // for smooth graph
        report = this.generateNullRows(report, dateRange);

        return new DataResponse(report, req.extras);
      case 'charges':
        // https://stripe.com/docs/api/charges/list
        req = await this.provider.requestReport(account.token, 'charges', 'list', {
          limit: 100,
          created: {
            gte: Math.floor(start.getTime() / 1000),
            lte: Math.floor(end.getTime() / 1000)
          },
          ...config.page
        });
        res = req.data as any;

        report = [];
        res.data.forEach((datum: any) => report.push({
          date: new Date(datum.created * 1000), // Unix epoch
          charge: {
            id: datum.id,

            status: datum.status,
            billing: datum.billing_details,

            // booleans for filtering
            is_paid: datum.paid,
            is_disputed: datum.disputed,
            is_refunded: datum.refunded,
            is_fraud: Boolean(datum.fraud_details.stripe_report) // TODO use for "High risk payments", maybe this is a wrong way to use it
          },
          customer_id: datum.customer, // for join, use for "Spend per customer"
          balance_transaction: datum.balance_transaction
        }));

        // for smooth graph
        report = this.generateNullRows(report, dateRange);

        return new DataResponse(report, req.extras);
      case 'customers':
        // https://stripe.com/docs/api/customers/list
        req = await this.provider.requestReport(account.token, 'customers', 'list', {
          limit: 100,
          created: {
            gte: Math.floor(start.getTime() / 1000),
            lte: Math.floor(end.getTime() / 1000)
          },
          ...config.page
        });
        res = req.data as any;

        report = [];
        res.data.forEach((datum: any) => report.push({
          date: new Date(datum.created * 1000), // Unix epoch
          customer: {
            id: datum.id,

            name: datum.name,
            email: datum.email,
            invoice_prefix: datum.invoice_prefix,
            description: datum.description
          },
        }));

        // for smooth graph
        report = this.generateNullRows(report, dateRange);

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }
}
