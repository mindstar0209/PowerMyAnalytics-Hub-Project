import * as oauth2 from 'simple-oauth2';
import fetch from 'node-fetch';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {AuthorizationError} from '../../utils/errors/errors';
import {constantcontactV3AuthenticationConfig, ConstantContactV3AuthenticationConfig} from './constantcontactV3.config';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';

export interface ConstantContactV3Account extends ProviderAccountDocument {
  timezone: string;
  migrated?: boolean; // indicates that the account is using v3 access token.
  campaigns?: any[];
}


export class ConstantContactV3OAuthProvider extends ConnectorGrantOAuthProvider<ConstantContactV3Account, ConstantContactV3AuthenticationConfig> {
  title = 'Constant Contact V3 (early access)';
  color = {base: '#1856ed', contrast: 'white'};

  additionalRedirectAuthFields = {
    approval_prompt: 'force',
    auth_type: 'reauthenticate'
  };

  constructor() {
    super('constantcontactV3', constantcontactV3AuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials', extra: any = null): Promise<oauth2.AccessToken> {
    const token = (await super.getAccessToken(code, grantType, extra)).token;

    // add token parameters
    token.expires_in = 7200;
    token.expires_at = new Date(Date.now() + token.expires_in * 1000);

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, type: string, otherParams: any = {}): Promise<DataResponse> {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting ConstantContact V3', url, token, type, otherParams);

    const res = await fetch(url, {
      headers: {
        'Authorization': 'Bearer ' + token.access_token
      }
    });

    const json = await res.json();

    if (!res.ok) {
      console.error(JSON.stringify(json));
      if (json[0].error_message === 'http.user.account.deactivated') {
        throw new AuthorizationError('User account deactivated');
      }
      throw new Error(json[0].error_message);
    }

    const extras = [];
    if (json._links) {
      const next = type === 'lists' ? 'cursor' : 'next';
      extras.push(new PaginationComplexResponse({[next]: json._links.next.href.split(`${next}=`)[1]}));
    }

    return new DataResponse(json, extras);
  }

  async getAccountByData(account: ConstantContactV3Account): Promise<ConstantContactV3Account> {
    if (!account.migrated) {
      throw new AuthorizationError('Access Token is invalid. Please re-authenticate via hub.'); // TODO update with Heather's error message and article link
    }

    return await super.getAccountByData(account);
  }

  async account(token: oauth2.Token) {
    const accountReq = await this.request('account/summary', token, 'account');
    const account = accountReq.data;

    return {
      id: account.encoded_account_id,
      name: `${account.organization_name} (${account.first_name} ${account.last_name})`,
      email: account.contact_email,
      photoURL: null,
      timezone: account.time_zone_id,
      migrated: true
    };
  }
}
