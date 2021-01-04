import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {CriteoAuthenticationConfig, criteoAuthenticationConfig} from './criteo.config';
import fetch from 'node-fetch';
import {AuthorizationError, TryAgainSoonError} from '../../utils/errors/errors';
import {ConnectorCredentialsOAuthProvider, defaultCredentialsFields} from '../base/base.oauth.credentials';
import {ConfigItem} from '../../../../shared/types/connector';
import {CriteoSubAccount} from './criteo.connector';

export interface CriteoAccount extends ProviderAccountDocument {
  advertisers?: CriteoSubAccount[];
}

export class CriteoOAuthProvider extends ConnectorCredentialsOAuthProvider<CriteoAccount, CriteoAuthenticationConfig> {
  title = 'Criteo';
  color = {base: '#FB9816', contrast: 'white'};

  credentialsInfo: ConfigItem[] = [
    {
      type: 'INFO_LIST',
      name: 'criteoInstructions',
      displayName: 'Create a dedicated API user with its own set of client_id and client_secret',
      options: [
        {label: 'Go To Criteo Management Center', value: 'https://marketing.criteo.com'},
        {
          label: 'Go To SETTINGS -> Team and then CREATE API USER (API User - REST API): Enter your email, Select role \'Business Manager\'.',
          value: ''
        },
        {label: 'Use API USER\'s Client ID and Client Secret as an input.', value: ''}
      ]
    }
  ];

  credentialsFields: ConfigItem[] = this.credentialsInfo.concat(defaultCredentialsFields);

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
          'authorization': 'Bearer ' + token.access_token,
          'content-type': 'application/json'
        },
        body: JSON.stringify(body),
        method
      });
    } catch (e) {
      console.error(e);
      if (e.errno === 'ECONNRESET') { // try to catch fetch econnreset TODO Amit try again live
        throw new TryAgainSoonError('fetch error, econnreset');
      }
      throw new Error('Investigate unknown fetch error');
    }

    // Must trim before parsing for `type=='report'`
    const json = JSON.parse(((await res.text()).trim()));

    if ('message' in json) {
      if (json.message === 'You do not have access to this resource.') {
        throw new AuthorizationError('You do not have access to this resource. Please select role \'Business Manager\' when creating the credentials.');
      }

      console.error(json);
      throw new Error(json.message);
    }

    return json;
  }


  async account(token: Token) {
    const advertisers = await this.request('v1/portfolio', token, 'profile');
    return {
      id: String(advertisers[0].advertiserId),
      name: advertisers[0].advertiserName,
      email: null,
      photoURL: null
    };
  }
}
