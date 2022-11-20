import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {CriteoAuthenticationConfig, criteoAuthenticationConfig, criteoSupportedCurrencies} from './criteo.config';
import fetch from 'node-fetch';
import {AuthorizationError, ServerError, TryAgainSoonError} from '../../utils/errors/errors';
import {
  ConnectorCredentialsOAuthProvider,
  defaultCredentialsFields,
  OAuthDetailsProvider,
} from '../base/base.oauth.credentials';
import {ConfigItem} from '../../../../shared/types/connector';
import {CriteoSubAccount} from './criteo.connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface CriteoAccount extends ProviderAccountDocument {
  advertisers?: CriteoSubAccount[];
  currency: string;
}

export class CriteoOAuthProvider extends ConnectorCredentialsOAuthProvider<CriteoAccount, CriteoAuthenticationConfig> {
  title = 'Criteo';
  color = {base: '#FB9816', contrast: 'white'};

  credentialsInfo: ConfigItem[] = [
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
      options: Object.keys(criteoSupportedCurrencies).map((key: string) => ({
        label: `${key} - ${criteoSupportedCurrencies[key].name} (${criteoSupportedCurrencies[key].symbol})`,
        value: key,
      })),
    },
  ];

  providerDetails = new OAuthDetailsProvider(this, this.credentialsInfo.concat(defaultCredentialsFields));

  constructor() {
    super('criteo', criteoAuthenticationConfig);
  }

  async request(path: string, token: Token, type: string, method?: string, body?: any, other_params: any = {}) {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

    console.info('requesting Criteo', url, token.access_token, type, method, body, other_params);

    let res;
    try {
      res = await fetch(url, {
        headers: {
          authorization: 'Bearer ' + token.access_token,
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
        method,
      });
    } catch (e) {
      console.error(e);
      if (e.errno === 'ECONNRESET') {
        // try to catch fetch econnreset TODO Amit try again live
        throw new TryAgainSoonError('fetch error, econnreset');
      }
      throw new Error('Investigate unknown fetch error');
    }

    // Must trim before parsing for `type=='report'`
    const text = await res.text();
    const json = JSON.parse(text.trim());

    if ('message' in json) {
      if (json.message === 'You do not have access to this resource.') {
        throw new AuthorizationError(
          "You do not have access to this resource. Please select role 'Business Manager' when creating the credentials."
        );
      }

      console.error(json);
      throw new ServerError(json.message);
    }

    if ('errors' in json && json.errors.length > 0) {
      // new error structure
      console.error(json);

      const error = json.errors[0];
      const errorMessage = `${error.title} - ${error.detail}`;
      if (error.type === 'authorization') {
        throw new AuthorizationError(errorMessage);
      }
      throw new ServerError(errorMessage);
    }

    return json;
  }

  async getScopes(
    accountSnapshot: FirebaseFirestore.DocumentSnapshot
  ): Promise<Dictionary<{label: string; isAuthorized: boolean}>> {
    return {
      general: {
        label:
          'Ensure read access is granted for all scopes. Go to Application details -> Authorization | https://support.powermyanalytics.com/portal/en/kb/articles/how-to-connect-to-criteo',
        isAuthorized: false,
      },
    };
  }

  async account(token: Token) {
    // will create separate account for each currency that the client want to report on
    const currency = token.credentials.currency;

    return {
      id: `${token.credentials.clientId}_${currency}`,
      name: `${token.credentials.name} (${currency})`,
      email: null,
      photoURL: null,
      currency,
    };
  }
}
