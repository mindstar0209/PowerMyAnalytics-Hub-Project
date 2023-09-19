import {
  AuthDetails,
  ClientCredentialsAuth,
  defaultCredentialsFields,
} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {TaboolaAccount} from '../taboola.account';
import {TaboolaAPIClient} from '../api/taboola.api';

export class TaboolaAuth extends ClientCredentialsAuth<TaboolaAccount> {
  authDetails: AuthDetails = new AuthDetails(
    this.type,
    // TODO edit fields if needed
    defaultCredentialsFields.concat([
      {
        type: 'INFO_LIST',
        name: 'taboolaInstructions',
        displayName: 'Ask your Taboola Account Manager for your Client ID and Client Secret.',
      },
    ])
  );

  constructor() {
    super('taboola', {
      tokenHost: 'https://backstage.taboola.com',
      tokenPath: '/backstage/oauth/token',
      apiUrl: 'https://backstage.taboola.com/backstage/api/1.0',
    });
  }

  static getClient(account: Partial<TaboolaAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new TaboolaAPIClient(account as TaboolaAccount);
  }

  async account(token: Token) {
    const client = TaboolaAuth.getClient({token});
    // TODO fix account method if needed
    const account = await this.request('/token-details', token);
    return {
      id: account.account_id,
      name: account.full_name,
      email: account.username,
      photoURL: null,
    };
  }
}
