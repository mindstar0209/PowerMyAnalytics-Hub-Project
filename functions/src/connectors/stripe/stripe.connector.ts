import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {StripeAccount, StripeOAuthProvider} from './stripe.oauth';
import Stripe from 'stripe';
import {Token} from 'simple-oauth2';

type StripeType = 'balance' | 'transactions';

export interface StripeReportDataConfig extends ReportDataConfig {
  type: StripeType;
  page?: any;
}

export class StripeConnector extends DataConnector<StripeAccount, StripeOAuthProvider, StripeReportDataConfig> {
  lifetimeReporting: any = {
    balance: ['date', [this.mainKey, 'balance_type']]
  };

  dateRangeExclusive = new Set<StripeType>(['transactions']);

  dataStudioConfig = {
    appsScriptId: '1Xuf6eQA8Un0qOPcyUe01O-55Okyy7SaKwv9WmuEKvkd9WOX1za_b_l7t',
    deploymentId: 'AKfycbxX8s8cVwirRM58LPjPfZV8GFeuqwYyWb1PPkjs_1uIoJovOayiH21w48U-P-IPz4JU',
    templateId: 'bedbbaad-36fd-4a71-84f9-0ec9f482fa85' // TODO
  };

  reportTypes: StripeType[] = ['balance', 'transactions'];

  constructor() {
    super('stripe', new StripeOAuthProvider());
  }

  stripeClient(token: Token) {
    return new Stripe(token.access_token, {apiVersion: '2020-03-02'});
  }

  async reportData(account: StripeAccount, dateRange: DateRange, config: StripeReportDataConfig): Promise<DataResponse> {
    const {start, end} = dateRange;

    const today = new Date();

    // https://www.npmjs.com/package/stripe
    const stripe = this.stripeClient(account.token);

    const extras = []; // pagination

    let res: any, report: any[];
    switch (config.type) {
      case 'balance':
        // https://stripe.com/docs/api/balance
        res = await stripe.balance.retrieve();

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
              balance_type: key, // available/pending/connect_reserved TODO add filter in the template (as currency filter)
              balance: datum,
              currency // make currency common field for all reports - use it on template currency filter
            });
          })
        });

        return new DataResponse(report);
      case 'transactions':
        // https://stripe.com/docs/api/balance_transactions/list
        res = await stripe.balanceTransactions.list({
          limit: 100,
          created: {
            gte: Math.floor(start.getTime() / 1000),
            lte: Math.floor(end.getTime() / 1000)
          },
          ...config.page
        });

        report = [];
        res.data.forEach((datum: any) => report.push({
          date: new Date(datum.created * 1000), // Unix epoch
          transaction: {
            id: datum.id,

            available_on_date: new Date(datum.available_on * 1000), // Unix epoch

            description: datum.description,
            status: datum.status,
            type: datum.reporting_category, // TODO add filter to the template

            amount: datum.amount / 100,
            fee: datum.fee / 100,
            net: datum.net / 100,
          },

          currency: datum.currency.toUpperCase(), // make currency common field for all reports - use it on template currency filter
          [`${datum.reporting_category}_id`]: datum.source // for future join
        }));

        if (res.has_more) {
          console.log('in pagination');
          const lastObjectId = res.data[res.data.length - 1].id;
          extras.push(new PaginationComplexResponse({starting_after: lastObjectId}));
        }
        return new DataResponse(report, extras);
      default:
        throw new Error('Must supply type');
    }
  }
}
