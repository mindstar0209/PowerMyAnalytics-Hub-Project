import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider} from '../base/base.oauth.credentials';
import {RemoteUnZipper} from '../../utils/remote-zip/remote-zip';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {CSV2JSON} from '../../utils/csv/csv-parser';
import {ConfigItem} from '../../../../shared/types/connector';
import uuid = require('uuid');
import {perfectAudienceAuthenticationConfig, PerfectAudienceAuthenticationConfig} from './perfectaudience.config';
import {PerfectAudienceSite} from './perfectaudience.connector';
import {decrypt, encrypt} from '../../utils/encryption/encryption';

export interface PerfectAudienceAccount extends ProviderAccountDocument {
  sites?: PerfectAudienceSite[];
}

export class PerfectAudienceOAuthProvider extends ConnectorCredentialsOAuthProvider<PerfectAudienceAccount, PerfectAudienceAuthenticationConfig> {
  title = 'Perfect Audience';
  color = {base: '#696969', contrast: 'white'};

  credentialsFields: ConfigItem[] = [
    {
      type: 'TEXTINPUT',
      name: 'clientId',
      displayName: 'Email',
      helpText: 'Your Email'
    }, {
      type: 'TEXTINPUT',
      name: 'clientSecret',
      displayName: 'Password',
      helpText: 'Your Password'
    }
  ];

  constructor() {
    super('perfectaudience', perfectAudienceAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('clientId', code.clientId);
    if (code.clientSecret) {  // is first login or refresh token
      console.info('clientSecret', code.clientSecret);
    } else {
      console.info('encryptedClientSecret', code.encryptedClientSecret);
      code.clientSecret = decrypt(code.encryptedClientSecret);
    }

    const url = this.config.tokenHost + this.config.tokenPath;

    const headers = {
      'content-type': 'application/x-www-form-urlencoded'
    };

    // body encoding
    const details: any = {
      email: code.clientId,
      password: code.clientSecret
    };

    const formBody = [];
    for (const property in details) {
      const encodedKey = encodeURIComponent(property);
      const encodedValue = encodeURIComponent(details[property]);
      formBody.push(encodedKey + '=' + encodedValue);
    }

    console.info('get token', url, headers, formBody);

    const res = await fetch(url, {
      headers,
      body: formBody.join('&').toString(),
      method: 'POST'
    });

    const json = await res.json();
    if ('error_code' in json) {
      throw new Error(json.error_code + ' - ' + json.error_message);
    }

    const token: any = {
      access_token: json.token
    };

    token.expires_in = 7200; // 2 hours
    token.expires_at = new Date(Date.now() + token.expires_in * 1000);
    token.credentials = {
      clientId: code.clientId,
      encryptedClientSecret: code.encryptedClientSecret ? code.encryptedClientSecret : encrypt(code.clientSecret)
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, type: string, method?: string, body?: any, other_params: any = {}, use_string_params: boolean = false) {
    const url = use_string_params ? this.config.apiUrl + path : this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

    console.info('requesting Walmart', url, token.access_token, type, method, body, other_params, use_string_params);

    const headers = {
      'authorization': 'Basic ' + token.credentials.credentialsBase64,
      'WM_SVC.NAME': 'Walmart Marketplace',
      'WM_SEC.ACCESS_TOKEN': token.access_token,
      'WM_QOS.CORRELATION_ID': uuid(),
      'content-type': 'application/json',
      'accept': 'application/json',
      'host': 'marketplace.walmartapis.com'
    };

    if (type === 'report') {
      let fileContent: string = await new RemoteUnZipper(url, 'zip', headers).load();
      fileContent = fileContent.replace(/\r\n/g, '\n');

      return CSV2JSON(fileContent);
    } else {

      const res = await fetch(url, {
        headers,
        body: JSON.stringify(body),
        method
      });

      const json = JSON.parse(((await res.text()).trim()));

      if ('errors' in json) {
        if (json.errors.error[0].code === 'CONTENT_NOT_FOUND.GMP_ORDER_API') {
          console.error(json.errors);
          return [];
        }
        console.error(json.errors);
        throw new Error(json.errors.error[0].description);
      }
      if ('error' in json) {
        console.error(json.error);
        throw new Error(json.error[0].description);
      }

      // pagination by type
      switch (type) {
        case 'items':
          if (json.nextCursor) {
            console.log('in pagination');

            // pagination until fetching all items (nextCursor not null in the last request)
            other_params.counter = other_params.counter ? other_params.counter + json.ItemResponse.length : json.ItemResponse.length;
            if (other_params.counter !== json.totalItems) {
              const next = await this.request('/v3/items', token, 'items', 'GET', undefined, {
                ...other_params,
                nextCursor: json.nextCursor
              });
              json.ItemResponse = json.ItemResponse.concat(next.ItemResponse);
            }
          }
          break;
        case 'orders':
          if (json.list.meta.nextCursor) {
            console.log('in pagination');
            const next = await this.request('/v3/orders' + json.list.meta.nextCursor, token, 'orders', 'GET', undefined, undefined, true);
            json.list.elements.order = json.list.elements.order.concat(next.list.elements.order);
          }
          break;
        case 'returns':
          if (json.meta.nextCursor) {
            console.log('in pagination');
            const next = await this.request('/v3/returns' + json.meta.nextCursor, token, 'returns', 'GET', undefined, undefined, true);
            json.returnOrders = json.returnOrders.concat(next.returnOrders);
          }
          break;
      }

      return json;
    }
  }

  async account(token: oauth2.Token) {
    const email = token.credentials.clientId;
    return {
      id: email,
      name: email,
      email,
      photoURL: null
    }
  }
}
