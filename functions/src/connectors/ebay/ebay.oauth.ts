import {default as oauth2, Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {ebayAuthenticationConfig, EbayAuthenticationConfig} from './ebay.config';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {base64encode} from '../../utils/base64/base64';
import fetch from 'node-fetch';

export type EbayAccount = ProviderAccountDocument;

export class EbayOAuthProvider extends ConnectorGrantOAuthProvider<EbayAccount, EbayAuthenticationConfig> {
  title = 'eBay';
  color = {base: '#b62020', contrast: 'white'};

  constructor() {
    super('ebay', ebayAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'authorization_code'): Promise<oauth2.AccessToken> {
    const url = this.config.tokenHost + this.config.tokenPath;

    const authorization = base64encode(this.config.clientId + ':' + this.config.clientSecret);

    const headers = {
      'authorization': 'Basic ' + authorization,
      'content-type': 'application/x-www-form-urlencoded'
    };

    // body encoding
    const details: any = {
      grant_type: grantType
    };

    switch (grantType) {
      case 'authorization_code':
        details.code = code;
        details.redirect_uri = this.config.redirectUri;
        break;
      case 'refresh_token':
        details.refresh_token = code;
        details.scope = this.config.authScope;
        break;
      default:
        throw new Error('Unknown grant type: ' + grantType);
    }

    const formBody = [];
    for (const property in details) {
      const encodedKey = encodeURIComponent(property);
      const encodedValue = encodeURIComponent(details[property]);
      formBody.push(encodedKey + '=' + encodedValue);
    }

    const res = await fetch(url, {
      headers,
      body: formBody.join('&').toString(),
      method: 'POST'
    });

    const token = await res.json();
    token.expires_at = new Date(Date.now() + token.expires_in * 1000);

    if (token.refresh_token_expires_in) {
      token.refresh_token_expires_at = new Date(Date.now() + token.refresh_token_expires_in * 1000);
    }

    if (!token.refresh_token && grantType === 'refresh_token') {
      token.refresh_token = code;
    }

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async account(token: Token) {
    const account = await this.accountRequest(token.access_token);
    console.log('Bing account', account);

    return {
      id: account.Id,
      name: account.Name ? (account.Name.FirstName + ' ' + account.Name.LastName) : account.UserName,
      email: account.ContactInfo && account.ContactInfo.Email ? account.ContactInfo.Email : account.UserName,
      photoURL: null
    };
  }
}
