import {Token} from 'simple-oauth2';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {AdRollAuthenticationConfig, adrollAuthenticationConfig} from './adroll.config';
import {ProviderAccountDocument} from '../base/account.document';
import {AdRollSubAccount} from './adroll.connector';
import fetch from 'node-fetch';
import {DataResponse} from '../base/data-response/data-response';
import {GraphQLClient} from 'graphql-request';
import {AuthorizationError} from '../../utils/errors/errors';

export interface AdRollAccount extends ProviderAccountDocument {
  advertisables?: AdRollSubAccount[];
}

export class AdRollOAuthProvider extends ConnectorGrantOAuthProvider<AdRollAccount, AdRollAuthenticationConfig> {
  title = 'AdRoll';
  color = {base: '#2C9FDD', contrast: 'white'};
  logoName = 'a_droll/a_droll'; // Because of adblockers...

  constructor() {
    super('adroll', adrollAuthenticationConfig);
  }

  async request(path: string, token: Token): Promise<DataResponse> {
    const reqUrl = this.config.apiUrl + path;

    console.info('Requesting AdRoll', reqUrl, token.access_token);

    const res = await fetch(reqUrl, {headers: {authorization: 'Bearer ' + token.access_token}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      const error = json.errors[0];
      const errorText = error.code + ': ' + error.message;
      if (error.message === 'Invalid user eid in external auth header') {
        throw new AuthorizationError(errorText);
      }
      throw new Error(errorText);
    }

    return new DataResponse(json.results);
  }

  async requestReport(token: Token, query: string) {
    console.info('Request AdRoll report', token.access_token, query);
    const graphQLClient = new GraphQLClient(this.config.graphQLUrl, {
      headers: {
        authorization: 'Bearer ' + token.access_token,
      },
    });

    let json: any;
    try {
      json = await graphQLClient.request(query);
    } catch (e) {
      console.error(e);
      let message;
      if (e.response.errors) {
        message = e.response.errors[0].message;
        if (
          message === 'Login credentials denied for user None (512)' ||
          'Invalid user eid in external auth header (512)'
        ) {
          throw new AuthorizationError(message);
        }
        throw new Error(message);
      }
      throw new Error(e.response.error);
    }

    return new DataResponse(json);
  }

  async account(token: Token) {
    const req = await this.request('organization/get', token);
    const res = req.data;
    return {
      id: res.eid,
      name: res.name,
      email: null, // Couldn't find a way to get email
      photoURL: null,
    };
  }
}
