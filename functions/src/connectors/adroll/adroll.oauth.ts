import {Token} from 'simple-oauth2';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {AdRollAuthenticationConfig, adrollAuthenticationConfig} from './adroll.config';
import {ProviderAccountDocument} from '../base/account.document';
import {AdRollSubAccount} from './adroll.connector';
import fetch from 'node-fetch';
import {DataResponse} from '../base/data-response/data-response';
import {GraphQLClient} from 'graphql-request';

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

    const res = await fetch(reqUrl, {headers: {'authorization': 'Bearer ' + token.access_token}});

    const json = await res.json();

    if (!res.ok) {
      const error = json.errors[0];
      throw new Error(error.code + ': ' + error.message);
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

    let json;
    try {
      json = await graphQLClient.request(query);
    } catch (e) {
      console.error(e);
      if (e.response.errors) {
        throw new Error(e.response.errors[0].message);
      }
      throw new Error(e.response.error);
    }

    return new DataResponse(json);
  }

  async account(token: Token) {
    const req = await this.request('organization/get', token);
    const res = req.data as any;
    return {
      id: res.eid,
      name: res.name,
      email: null, // Couldn't find a way to get email
      photoURL: null
    }
  }
}
