import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {QuoraAuthenticationConfig, quoraAuthenticationConfig} from './quora.config';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {QuoraSubAccount} from './quora.connector';
import {BadRequestError} from '../../utils/errors/errors';

export interface QuoraAccount extends ProviderAccountDocument {
  accounts?: QuoraSubAccount[];
}

export class QuoraOAuthProvider extends ConnectorGrantOAuthProvider<QuoraAccount, QuoraAuthenticationConfig> {
  title = 'Quora Ads';
  color = {base: '#b92b27', contrast: 'black'};

  constructor() {
    super('quora', quoraAuthenticationConfig);
  }

  async requestSync(path: string, token: Token, type: string, otherParams: any = {}): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.request(
        pagination.page || path,
        token,
        type,
        otherParams,
        Boolean(pagination.page)
      );
      data = data.concat(response.data.data);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async request(
    path: string,
    token: Token,
    type: string,
    otherParams: any = {},
    isPaging = false
  ): Promise<DataResponse> {
    const reqUrl = isPaging ? path : this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('Requesting Quora', reqUrl, token, type, otherParams);

    const res = await fetch(reqUrl, {headers: {authorization: 'Bearer ' + token.access_token}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      const message = json.error.message;
      if (message.indexOf('Invalid fields') > -1) {
        throw new BadRequestError(message);
      }
      throw new Error(message);
    }

    // pagination
    const extras = [];
    if (json.paging && json.paging.next) {
      console.log('in pagination');
      extras.push(new PaginationComplexResponse(json.paging.next));
    }

    return new DataResponse(json, extras);
  }

  async account(token: Token) {
    const accountReq = await this.request('me', token, 'profile');
    const account = accountReq.data.data;

    return {
      id: account.id,
      name: account.publicName,
      email: null,
      photoURL: null,
    };
  }
}
