import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {StripeAccount, StripeOAuthProvider} from './stripe.oauth';
import Stripe from 'stripe';

type StripeType = 'balance' | 'transactions';

export interface StripeReportDataConfig extends ReportDataConfig {
  type: StripeType;
}

export class StripeConnector extends DataConnector<StripeAccount, StripeOAuthProvider, StripeReportDataConfig> {
  lifetimeReporting: any = {
    balance: ['date', [this.mainKey]]
  };

  dateRangeExclusive = new Set<StripeType>(['transactions']);

  dataStudioConfig = {
    appsScriptId: '1XpTNLArdTiLY_qM7G5e2Sus7hFstJZRk6D0OUsFYPSRvdkRyGpbVF4A-', // TODO
    deploymentId: 'AKfycbyLETMhRLQdtDBzIJGFs0iWcIUrrGvsoO3qWuqh653c7Wt0qFfNG7YIMVMPX8SEnLnX', // TODO
    templateId: '1v607fIOoUro1Uq5H_H5S6GaLlMOLImEp' // TODO
  };

  reportTypes: StripeType[] = ['balance', 'transactions'];

  constructor() {
    super('stripe', new StripeOAuthProvider());
  }

  async reportData(account: StripeAccount, dateRange: DateRange, config: StripeReportDataConfig): Promise<DataResponse> {
    const {start, end} = dateRange;

    // https://www.npmjs.com/package/stripe
    const stripe = new Stripe(account.token.access_token, {apiVersion: '2020-03-02'});

    let req: any, res: any;
    switch (config.type) {
      case 'balance':
        // https://stripe.com/docs/api/balance
        req = await stripe.balance.retrieve();
        res = req;

        return new DataResponse(res);
      case 'transactions':
        // https://stripe.com/docs/api/balance_transactions/list
        req = await stripe.balanceTransactions.list({
          limit: 100,
          created: {
            gte: Math.floor(start.getTime() / 1000),
            lte: Math.floor(end.getTime() / 1000)
          }
        }); // TODO pagination

        res = req;

        return new DataResponse(res);
      default:
        throw new Error('Must supply type');
    }
  }
}
