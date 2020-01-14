import * as oauth2 from 'simple-oauth2';
import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {QuickBooksAuthenticationConfig, quickbooksAuthenticationConfig} from './quickbooks.config';
import fetch from 'node-fetch';
// @ts-ignore
import * as QuickBooksNode from 'node-quickbooks';

export type QuickBooksAccount = ProviderAccountDocument;

export class QuickBooksOAuthProvider extends ConnectorGrantOAuthProvider<QuickBooksAccount, QuickBooksAuthenticationConfig> {
  title = 'QuickBooks';
  color = {base: '#108000', contrast: 'white'};

  constructor() {
    super('quickbooks', quickbooksAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials', extra: any = null): Promise<oauth2.AccessToken> {
    console.log(extra.query);

    if (grantType === 'authorization_code' && !('realmId' in extra.query)) {
      throw new Error('connection error');
    }
    const token: Token = await super.getAccessToken(code, grantType, extra);

    switch (grantType) { // store realmId in token (basically for the first profile request)
      case 'authorization_code':
        token.realmId = extra.query.realmId;
        break;
      case 'refresh_token':
        token.realmId = this.id(extra);
        break;
    }

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  newQuickBooksNode(account: QuickBooksAccount) {
    return new QuickBooksNode(
      this.config.clientId, /* app key*/
      this.config.clientSecret, /* app secret*/
      account.token.access_token, /* oAuth access token */
      false, /* no token secret for oAuth 2.0 */
      account.id, /* realmId*/
      false, /* use a sandbox account */
      false, /* turn debugging on */
      this.config.defaultMinorversion, /* minor version */
      '2.0', /* oauth version */
      account.token.refresh_token /* refresh token */);
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}) {
    if (!('minorversion' in otherParams)) {
      otherParams.minorversion = this.config.defaultMinorversion;
    }

    const url = type === 'profile' ? this.config.profileUrl + path : this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting QuickBooks', url, token.access_token, type, otherParams);

    const res = await fetch(url, {
      headers: {
        'authorization': 'Bearer ' + token.access_token,
        'accept': 'application/json'
      }
    });

    const json = await res.json();

    if ('fault' in json) {
      console.error(json);
      throw new Error(json.fault.error[0].message);
    }
    if ('Fault' in json) {
      console.error(json);
      throw new Error(json.Fault.Error[0].Message);
    }

    return json;
  }

  async account(token: Token) {
    const account = await this.request('v1/openid_connect/userinfo', token.access_token, 'profile');
    const company = await this.request(`v3/company/${token.realmId}/companyinfo/${token.realmId}`, token.access_token, 'company');
    const realmId = token.realmId;

    return {
      id: realmId,
      name: company.CompanyInfo.CompanyName,
      email: account.email,
      photoURL: null,
      ...account
    }
  }
}
