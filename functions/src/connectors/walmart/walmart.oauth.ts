import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider, defaultCredentialsFields} from '../base/base.oauth.credentials';
import {walmartAuthenticationConfig, WalmartAuthenticationConfig} from './walmart.config';
import {RemoteUnZipper} from '../../utils/remote-zip/remote-zip';
import {base64encode} from '../../utils/base64/base64';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {CSV2JSON} from '../../utils/csv/csv-parser';
import {ConfigItem} from '../../../../shared/types/connector';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import uuid = require('uuid');

export type WalmartAccount = ProviderAccountDocument;

export class WalmartOAuthProvider extends ConnectorCredentialsOAuthProvider<WalmartAccount, WalmartAuthenticationConfig> {
  title = 'Walmart';
  color = {base: '#DAA520', contrast: 'white'};

  credentialsFields: ConfigItem[] = defaultCredentialsFields.concat([
    {
      type: 'TEXTINPUT',
      name: 'name',
      displayName: 'Name',
      helpText: 'Give account a nickname'
    }
  ]);

  constructor() {
    super('walmart', walmartAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('clientId', code.clientId);
    console.info('clientSecret', code.clientSecret);

    const url = this.config.tokenHost + this.config.tokenPath;

    const authorization = base64encode(code.clientId + ':' + code.clientSecret);
    const headers = {
      'authorization': 'Basic ' + authorization,
      'content-type': 'application/x-www-form-urlencoded',
      'accept': 'application/json',
      'WM_SVC.NAME': 'Walmart Marketplace',
      'WM_QOS.CORRELATION_ID': uuid(),
      'WM_SVC.VERSION': '1.0.0',
    };

    console.log('get token', url, headers);

    const res = await fetch(url, {
      headers,
      body: 'grant_type=client_credentials',
      method: 'POST'
    });

    const token = await res.json();

    if ('error' in token) {
      throw new Error(token.error[0].code + ' - ' + token.error[0].description);
    }

    token.expires_at = new Date(Date.now() + token.expires_in * 1000);
    token.credentials = code;
    token.credentials.credentialsBase64 = authorization;

    if (!token.credentials.name) {
      throw new Error('No name in the token credentials');
    }

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, type: string, method?: string, otherParams: any = {}): Promise<DataResponse> {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting Walmart', url, token.access_token, type, method, otherParams);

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

      return new DataResponse(CSV2JSON(fileContent));
    } else {
      const res = await fetch(url, {
        headers,
        method
      });

      const json = JSON.parse(((await res.text()).trim()));

      if ('errors' in json) {
        if (json.errors.error[0].code === 'CONTENT_NOT_FOUND.GMP_ORDER_API') {
          console.error(json.errors);
          return new DataResponse([]);
        }
        console.error(json.errors);
        throw new Error(json.errors.error[0].description);
      }
      if ('error' in json) {
        console.error(json.error);
        throw new Error(json.error[0].description);
      }

      const extras = [];
      // pagination by type
      switch (type) {
        case 'orders':
          if (json.list.meta.nextCursor) {
            console.log('in pagination');
            extras.push(new PaginationComplexResponse(json.list.meta.nextCursor));
          }
          break;
        case 'returns':
          if (json.meta.nextCursor) {
            console.log('in pagination');
            extras.push(new PaginationComplexResponse(json.meta.nextCursor));
          }
          break;
      }

      return new DataResponse(json, extras);
    }
  }

  async account(token: oauth2.Token) {
    return {
      id: token.credentials.clientId,
      name: token.credentials.name,
      email: null,
      photoURL: null
    }
  }
}
