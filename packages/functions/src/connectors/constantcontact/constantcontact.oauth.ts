import * as oauth2 from 'simple-oauth2';
import fetch from 'node-fetch';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {constantcontactAuthenticationConfig, ConstantContactAuthenticationConfig} from './constantcontact.config';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {AuthorizationError} from '../../utils/errors/errors';

export interface ConstantContactAccount extends ProviderAccountDocument {
  timezone: string;
  campaigns?: any[];
}


export class ConstantContactOAuthProvider extends ConnectorGrantOAuthProvider<ConstantContactAccount, ConstantContactAuthenticationConfig> {
  title = 'Constant Contact';
  color = {base: '#1856ed', contrast: 'white'};

  constructor() {
    super('constantcontact', constantcontactAuthenticationConfig);
  }

  // support regular pagination for non-report entities
  async requestSync(path: string, token: oauth2.Token, type: string, otherParams: any = {}): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse({});
    let data: any[] = [];
    let actualOtherParams: any = otherParams;
    while (pagination) {
      const req: DataResponse = await this.request(path, token, type, {...actualOtherParams, ...pagination.page});
      const response = req.data;
      data = data.concat(response.results);

      pagination = req.extras.length > 0 ? req.extras[0] as PaginationComplexResponse : null;
      actualOtherParams = {};
    }

    return data;
  }


  async request(path: string, token: oauth2.Token, type: string, otherParams: any = {}): Promise<DataResponse> {
    otherParams.api_key = this.config.clientId;
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting ConstantContact', url, token, type, otherParams);

    const res = await fetch(url, {
      headers: {
        'Authorization': 'Bearer ' + token.access_token
      }
    });

    const json = await res.json();

    if (!res.ok) {
      if (json[0].error_message === 'http.user.account.deactivated') {
        throw new AuthorizationError('User account deactivated');
      }
      console.error(json);
      throw new Error(json[0].error_message);
    }

    const extras = [];
    if (json.meta && json.meta.pagination && json.meta.pagination.next_link) {
      const next = json.meta.pagination.next_link.split('=')[1];
      extras.push(new PaginationComplexResponse({next}));
    }

    return new DataResponse(json, extras);
  }

  async account(token: oauth2.Token) {
    const accountReq = await this.request('account/info', token, 'account');
    const account = accountReq.data;

    return {
      id: account.email,
      name: `${account.organization_name} (${account.first_name} ${account.last_name})`,
      email: account.email,
      photoURL: null,
      timezone: account.time_zone
    };
  }
}
