import {AuthDetails, ClientCredentialsAuth} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {ShareASaleAccount} from '../shareasale.account';
import {ShareASaleAPIClient} from '../api/shareasale.api';
import {ConfigItem} from '@pma/shared/types/connector';
import * as oauth2 from 'simple-oauth2';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';

const shareASaleCredentialsFields: ConfigItem[] = [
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
];

export class ShareASaleAuth extends ClientCredentialsAuth<ShareASaleAccount> {
  authDetails: AuthDetails = new AuthDetails(this.type, shareASaleCredentialsFields);

  constructor() {
    super('shareasale', {tokenHost: 'https://host', tokenPath: '-'});
  }

  static getClient(account: Partial<ShareASaleAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new ShareASaleAPIClient(account as ShareASaleAccount);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('code', code);

    const token = {
      token: code.token,
      apiSecret: code.apiSecret,
      merchantId: code.merchantId,
      name: code.name,
    };

    const client = ShareASaleAuth.getClient({token});
    await client.verifyCredentials();

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async account(token: Token) {
    return {
      id: token.merchantId,
      name: token.name,
      email: null,
      photoURL: null,
    };
  }
}
