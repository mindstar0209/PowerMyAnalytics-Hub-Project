import {AuthDetails, ClientCredentialsAuth} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {ShipStationAccount} from '../shipstation.account';
import {ShipStationAPIClient} from '../api/shipstation.api';
import {ConfigItem} from '@pma/shared/types/connector';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import {base64encode} from '@pma/functions/src/utils/base64/base64';

const shipStationCredentialFields: ConfigItem[] = [
  {
    type: 'INFO_LIST',
    name: 'shipStationInstructions',
    displayName: 'Obtain your API Keys',
    options: [
      {
        label: 'Follow the instructions in How to Connect to Shipstation',
        value:
          'https://support.powermyanalytics.com/portal/en/kb/articles/how-to-connect-to-shipstation#Check_Your_Permissions',
      },
    ],
  },
  {
    type: 'TEXTINPUT',
    name: 'apiKey',
    displayName: 'API Key',
  },
  {
    type: 'TEXTINPUT',
    name: 'apiSecret',
    displayName: 'API Secret',
  },
];

export class ShipStationAuth extends ClientCredentialsAuth<ShipStationAccount> {
  authDetails: AuthDetails = new AuthDetails(this.type, shipStationCredentialFields);

  constructor() {
    super('shipstation', {tokenHost: 'https://host', tokenPath: '-'});
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('apiKey', code.apiKey);
    console.info('apiSecret', code.apiSecret);

    const token = {authorization: base64encode(code.apiKey + ':' + code.apiSecret)};

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  static getClient(account: Partial<ShipStationAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new ShipStationAPIClient(account as ShipStationAccount);
  }

  async account(token: Token) {
    const client = ShipStationAuth.getClient({token});
    const req = await client.me();
    const user = req.data[0];
    return {
      id: user.userId,
      name: user.name,
      email: null,
      photoURL: null,
      userName: user.userName,
    };
  }
}
