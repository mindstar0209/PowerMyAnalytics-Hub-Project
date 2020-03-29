import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {QuoraAuthenticationConfig, quoraAuthenticationConfig} from './quora.config';
import fetch from 'node-fetch';
import {DataResponse} from '../base/data-response/data-response';
import {QuoraSubAccount} from './quora.connector';

export interface QuoraAccount extends ProviderAccountDocument {
  accounts?: QuoraSubAccount[];
}

export class QuoraOAuthProvider extends ConnectorGrantOAuthProvider<QuoraAccount, QuoraAuthenticationConfig> {
  title = 'Quora WIP';
  color = {base: '#b92b27', contrast: 'black'};

  constructor() {
    super('quora', quoraAuthenticationConfig);
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}): Promise<DataResponse> {
    const reqUrl = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('Requesting Quora', reqUrl, token, type, otherParams);

    const res = await fetch(reqUrl, {headers: {'authorization': 'Bearer ' + token.access_token}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      throw new Error(json.code + ': ' + json.message);
    }

    return new DataResponse(json);
  }

  async account(token: Token) {
    const accountReq = await this.request('me', token, 'profile');
    const account = (accountReq.data as any).data;

    return {
      id: account.id,
      name: account.publicName,
      email: null,
      photoURL: null
    }
  }
}
