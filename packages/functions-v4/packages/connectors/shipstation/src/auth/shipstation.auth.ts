import {
  AuthDetails,
  ClientCredentialsAuth,
  defaultCredentialsFields,
} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {ShipStationAccount} from '../shipstation.account';
import {ShipStationAPIClient} from '../api/shipstation.api';

export class ShipStationAuth extends ClientCredentialsAuth<ShipStationAccount> {
  authDetails: AuthDetails = new AuthDetails(
    this.type,
    // TODO edit fields if needed
    defaultCredentialsFields.concat('')
  );

  constructor() {
    super('shipstation', {tokenHost: 'https://host', tokenPath: '-', apiUrl: 'https://ssapi.shipstation.com/'});
  }

  static getClient(account: Partial<ShipStationAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new ShipStationAPIClient(account as ShipStationAccount);
  }

  async account(token: Token) {
    const client = ShipStationAuth.getClient({token});
    // TODO fix account method if needed
    const req = await this.request('users', token);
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
