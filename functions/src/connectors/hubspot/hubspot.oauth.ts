import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {hubspotAuthenticationConfig, HubSpotAuthenticationConfig} from './hubspot.config';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {HubSpotCustomProperty} from './hubspot.connector';
import {AuthorizationError, TryAgainSoonError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface HubSpotAccount extends ProviderAccountDocument {
  customproperties?: Dictionary<HubSpotCustomProperty[]>;
  dealOwners?: Dictionary;
  dealStages?: Dictionary;
  scopes: string[];
}

export class HubSpotOAuthProvider extends ConnectorGrantOAuthProvider<HubSpotAccount, HubSpotAuthenticationConfig> {
  title = 'HubSpot';
  color = {base: '#ff6f69', contrast: 'black'};

  additionalRedirectAuthFields = {
    optional_scope: 'social tickets'
  };

  constructor() {
    super('hubspot', hubspotAuthenticationConfig);
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}, body = null, method = 'GET'): Promise<DataResponse> {
    const url = this.config.apiUrl + path + '?' + this.queryString(otherParams);
    const headers = {
      'authorization': 'Bearer ' + token.access_token,
      'content-type': 'application/json',
    };

    const actualBody = body ? {body: JSON.stringify(body)} : {};

    console.info('requesting HubSpot', url, token.access_token, type, otherParams, actualBody, method);
    const res = await fetch(url, {
      headers,
      ...actualBody,
      method
    });
    let json;
    try {
      json = await res.json();
    } catch (e) {
      console.error(e);
      throw new TryAgainSoonError('could not parse json, got html')
    }

    if ('status' in json && json.status === 'error') {
      console.error(json);
      if (json.message.indexOf('does not have proper permissions!') > -1 ||
        json.message.indexOf('Insufficient scopes') > -1) {
        throw new AuthorizationError('Your account\'s hubspot plan don\'t have access to this report');
      }
      throw new Error(json.message);
    }

    // pagination
    const extras = [];
    switch (type) {
      case 'lists':
        if ('has-more' in json && json['has-more'] === true) {
          extras.push(new PaginationComplexResponse({offset: json.offset}));
        }
        break;
      // case 'campaigns':
      // case 'events':
      //   if ('hasMore' in json && json.hasMore === true) {
      //     extras.push(new PaginationComplexResponse({offset: json.offset}));
      //   }
      //   break;
      case 'emails':
        if (json.offset + json.limit < json.total) {
          extras.push(new PaginationComplexResponse({offset: json.offset + json.limit}));
        }
        break;
      case 'contacts':
        if ('has-more' in json && json['has-more'] === true) {
          extras.push(new PaginationComplexResponse({vidOffset: json['vid-offset']}));
        }
        break;
      case 'deals':
        if (json.paging) {
          extras.push(new PaginationComplexResponse(json.paging.next.after));
        }
        break;
    }

    return new DataResponse(json, extras);
  }

  async account(token: Token) {
    const accessReq = await this.request(`oauth/v1/access-tokens/${token.access_token}`, token, 'access token data');
    const access = accessReq.data as any;
    const ownerReq = await this.request('owners/v2/owners', token, 'owners');
    const owner = (ownerReq.data as any).find((e: any) => e.email === access.user.toLowerCase());
    delete owner.portalId;

    return {
      id: String(access.hub_id),
      name: owner.firstName + ' ' + owner.lastName + ' - ' + access.hub_domain,
      email: owner.email,
      photoURL: null,
      domain: access.hub_domain,
      scopes: access.scopes,
      ...owner
    };
  }
}
