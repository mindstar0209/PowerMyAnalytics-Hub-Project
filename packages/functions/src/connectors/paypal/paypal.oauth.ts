import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {paypalAuthenticationConfig, PayPalAuthenticationConfig} from './paypal.config';
import {canSplitDateRange, equallySplitDateRange} from '../../utils/split-date-range/split-date-range';
import {AuthorizationError} from '../../utils/errors/errors';
import {DataResponse} from '../base/data-response/data-response';
import {DateRange} from '../../../../shared/interfaces/date-range';
// @ts-ignore
import * as paypalClient from 'paypal-nvp-api';

export type PayPalAccount = ProviderAccountDocument;

export class PayPalOAuthProvider extends ConnectorCredentialsOAuthProvider<PayPalAccount, PayPalAuthenticationConfig> {
  title = 'PayPal';
  color = {base: '#003087', contrast: 'white', iconColors: ['#00457C', '#0079C1']};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'paypalInstructions',
      displayName: 'Obtain your API Credentials',
      options: [
        {
          label: 'How to find my API Credentials',
          value: 'https://support.powermyanalytics.com/portal/en/kb/articles/how-to-connect-to-paypal',
        },
        {label: 'Use your API Credentials as an input.', value: ''},
      ],
    },
    {
      type: 'TEXTINPUT',
      name: 'apiUsername',
      displayName: 'API Username',
      helpText: 'Your API Username',
    },
    {
      type: 'TEXTINPUT',
      name: 'apiPassword',
      displayName: 'API Password',
      helpText: 'Your API Password',
    },
    {
      type: 'TEXTINPUT',
      name: 'signature',
      displayName: 'Signature',
      helpText: 'Your Signature',
    },
    {
      type: 'TEXTINPUT',
      name: 'name',
      displayName: 'Name',
      helpText: 'Give account a nickname',
    },
  ]);

  constructor() {
    super('paypal', paypalAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('code', code);

    const token = {
      username: code.apiUsername,
      password: code.apiPassword,
      signature: code.signature,
      name: code.name,
    };

    // dummy request to check the keys
    await this.request('GetBalance', token, 'balance');

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  buildDataTransactions(res: any) {
    const transactions = [];
    let counter = 0;

    // if got data
    while (res['L_TRANSACTIONID' + counter]) {
      transactions.push({
        date: res['L_TIMESTAMP' + counter],
        timezone: res['L_TIMEZONE' + counter],
        type: res['L_TYPE' + counter],
        fromEmailAddress: res['L_EMAIL' + counter],
        name: res['L_NAME' + counter],
        transaction_ID: res['L_TRANSACTIONID' + counter],
        status: res['L_STATUS' + counter],
        amount: res['L_AMT' + counter],
        currency: res['L_CURRENCYCODE' + counter],
        fee_amount: res['L_FEEAMT' + counter],
        net_amount: res['L_NETAMT' + counter],
      });

      counter++;
    }

    return transactions;
  }

  async request(path: string, token: oauth2.Token, type: string, other_params: any = {}): Promise<DataResponse> {
    console.info('requesting PayPal', path, token, other_params);

    const pClient = paypalClient({
      mode: 'live',
      ...token,
    });

    const json = await pClient.request(path, other_params);

    if (json.ACK === 'Failure') {
      console.error(json, other_params);
      if (json.L_ERRORCODE0 === '10002') {
        throw new AuthorizationError(json.L_SHORTMESSAGE0 + ' - ' + json.L_LONGMESSAGE0);
      }
      throw new Error(json.L_SHORTMESSAGE0 + ' - ' + json.L_LONGMESSAGE0);
    }

    if (type === 'transactions') {
      if (
        json.ACK === 'SuccessWithWarning' &&
        json.L_LONGMESSAGE0 ===
          'The number of results were truncated. Please change your search parameters if you wish to see all your results.'
      ) {
        const dateRange: DateRange = {
          start: other_params.StartDate,
          end: other_params.EndDate,
          exclusive: true,
        };

        let reports;
        if (canSplitDateRange(dateRange)) {
          const dateRanges = equallySplitDateRange(dateRange);

          console.info('Data limit reached. Splitting request by date', dateRanges);

          reports = await Promise.all(
            dateRanges.map(({start, end}) =>
              this.request(path, token, type, {
                StartDate: start.toISOString().substr(0, 10) + 'T00:00:00Z',
                EndDate: end.toISOString().substr(0, 10) + 'T00:00:00Z',
              })
            )
          );

          return new DataResponse(reports.map(r => r.data).reduce((a, b) => a.concat(b), []));
        } else {
          // split the date itself
          const startTime = new Date(dateRange.start).getTime();
          const endTime = new Date(dateRange.end).getTime();
          const diff = endTime - startTime;
          if (diff >= 2000) {
            const mid = new Date(startTime + diff / 2).toISOString().split('.')[0] + 'Z';

            console.info('Data limit reached. Splitting the day itself', dateRange.start, mid, dateRange.end);

            reports = await Promise.all([
              this.request(path, token, type, {
                StartDate: dateRange.start,
                EndDate: mid,
              }),
              this.request(path, token, type, {
                StartDate: mid,
                EndDate: dateRange.end,
              }),
            ]);

            return new DataResponse(reports.map(r => r.data).reduce((a, b) => a.concat(b), []));
          } else {
            throw new Error("Can't split less then 2 seconds");
          }
        }
      } else {
        return new DataResponse(this.buildDataTransactions(json));
      }
    }

    return new DataResponse(json);
  }

  async account(token: oauth2.Token) {
    return {
      id: token.username,
      name: token.name,
      email: null,
      photoURL: null,
    };
  }
}
