import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {CSV2JSON} from '../../utils/csv/csv-parser';
import {ShareASaleAuthenticationConfig, shareASaleAuthenticationConfig} from './shareasale.config';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import * as crypto from 'crypto';
import {AuthorizationError, UnrecoverableError} from '../../utils/errors/errors';
import {DataResponse} from '../base/data-response/data-response';
import {SHARE_A_SALE_API_VERSION} from '../../constants';

export type ShareASaleAccount = ProviderAccountDocument;

export class ShareASaleOAuthProvider extends ConnectorCredentialsOAuthProvider<
  ShareASaleAccount,
  ShareASaleAuthenticationConfig
> {
  title = 'ShareASale';
  color = {base: '#ffcc00', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'shareasaleInstructions',
      displayName: 'Obtain your API Keys',
      options: [
        {label: 'Go To Merchant API', value: 'https://account.shareasale.com/m-apiips.cfm'},
        {
          label: 'Select "Require IP address match only for version 1.1 and lower" and click "Update Settings".',
          value: '',
        },
        {label: 'Use your Token, API Secret and Merchant ID as an input.', value: ''},
      ],
    },
    {
      type: 'TEXTINPUT',
      name: 'token',
      displayName: 'Token',
      helpText: 'Your Token',
    },
    {
      type: 'TEXTINPUT',
      name: 'apiSecret',
      displayName: 'API Secret',
      helpText: 'Your API Secret',
    },
    {
      type: 'TEXTINPUT',
      name: 'merchantId',
      displayName: 'Merchant ID',
      helpText: 'Your account a nickname',
    },
    {
      type: 'TEXTINPUT',
      name: 'name',
      displayName: 'Name',
      helpText: 'Give account a nickname',
    },
  ]);

  constructor() {
    super('shareasale', shareASaleAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('code', code);

    const token = {
      token: code.token,
      apiSecret: code.apiSecret,
      merchantId: code.merchantId,
      name: code.name,
    };

    // ask dummy request to check credentials (bannerList is not in the 200 report requests limit)
    await this.request(token, {
      action: 'bannerList',
      version: SHARE_A_SALE_API_VERSION,
      modifiedSince: new Date(),
      merchantId: token.merchantId,
      token: token.token,
    });

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(token: oauth2.Token, other_params: any = {}): Promise<DataResponse> {
    const url = this.config.apiUrl + '?' + new URLSearchParams(other_params);

    console.info('requesting ShareASale', url, token, other_params);

    const timestamp = new Date().toUTCString();
    const sig = token.token + ':' + timestamp + ':' + other_params.action + ':' + token.apiSecret;
    const sig_hash = crypto.createHash('sha256').update(sig).digest('hex');

    const res = await fetch(url, {
      headers: {
        'x-ShareASale-Date': timestamp,
        'x-ShareASale-Authentication': sig_hash,
      },
    });

    const csv = await res.text();

    if (csv.indexOf('Error Code') !== -1) {
      console.error(csv);
      if (csv.indexOf('Invalid Account') !== -1) {
        throw new AuthorizationError(csv);
      }
      if (csv.indexOf('Error Code 4014') !== -1) {
        throw new UnrecoverableError('Max Monthly API requests reached');
      }
      throw new Error(csv);
    }

    return new DataResponse(CSV2JSON(csv));
  }

  async account(token: oauth2.Token) {
    return {
      id: token.merchantId,
      name: token.name,
      email: null,
      photoURL: null,
    };
  }
}
