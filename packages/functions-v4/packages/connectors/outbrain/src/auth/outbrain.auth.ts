import {
  AuthDetails,
  ClientCredentialsAuth,
  defaultCredentialsFields,
} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {OutbrainAccount} from '../outbrain.account';
import {OutbrainAPIClient} from '../api/outbrain.api';

export class OutbrainAuth extends ClientCredentialsAuth<OutbrainAccount> {
  authDetails: AuthDetails = new AuthDetails(
    this.type,
    // TODO edit fields if needed
    defaultCredentialsFields.concat('')
  );

  constructor() {
    super('outbrain', {
      tokenHost: 'https://api.outbrain.com/amplify/v0.1/',
      tokenPath: 'login',
      apiUrl: 'https://api.outbrain.com/amplify/v0.1/',
    });
  }

  static getClient(account: Partial<OutbrainAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new OutbrainAPIClient(account as OutbrainAccount);
  }

  async account(token: Token) {
    const client = OutbrainAuth.getClient({token});
    // TODO fix account method if needed
    const email = token.credentials.email;
    return {
      id: email,
      name: email,
      email: null,
      photoURL: null,
    };
  }
}
