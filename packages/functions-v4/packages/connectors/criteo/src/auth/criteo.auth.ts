import {
  AuthDetails,
  ClientCredentialsAuth,
  defaultCredentialsFields,
} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {CriteoAccount} from '../criteo.account';
import {CriteoAPIClient} from '../api/criteo.api';
import {criteoSupportedCurrencies} from '../connectors/criteo/constants';
import {ConfigItem} from '@pma/shared/types/connector';
import {currencies} from '@pma/shared/utils/currencies/currencies';

const criteoCredentialsFields: ConfigItem[] = [
  {
    type: 'INFO_LIST',
    name: 'criteoInstructions',
    displayName: 'Create criteo app',
    options: [
      {
        label: 'Follow this guide',
        value: 'https://support.powermyanalytics.com/portal/en/kb/articles/criteo-re-authentication-process',
      },
      {label: 'Enter all fields below, including App Client ID and Client Secret.', value: ''},
    ],
  },
  {
    type: 'TEXTINPUT',
    name: 'name',
    displayName: 'Name',
    helpText: 'Give account a nickname',
  },
  {
    type: 'SELECT_SINGLE',
    name: 'currency',
    displayName: 'Reporting Currency',
    helpText: 'Select your reporting currency',
    options: criteoSupportedCurrencies.map((key: string) => ({
      label: `${currencies[key].name} (${currencies[key].symbol})`,
      value: key,
    })),
  },
];

export class CriteoAuth extends ClientCredentialsAuth<CriteoAccount> {
  constructor() {
    super('criteo', {
      tokenHost: 'https://api.criteo.com/',
      tokenPath: 'oauth2/token',
    });
  }

  authDetails = new AuthDetails(this.type, criteoCredentialsFields.concat(defaultCredentialsFields));

  static getClient(account: Partial<CriteoAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new CriteoAPIClient(account as CriteoAccount);
  }

  async account(token: Token) {
    // will create separate account for each currency that the client want to report on
    const currency = token.credentials.currency || 'USD';
    return {
      id: `${token.credentials.clientId}_${currency}`,
      name: `${token.credentials.name} (${currency})`,
      email: null,
      photoURL: null,
      currency,
    };
  }
}
