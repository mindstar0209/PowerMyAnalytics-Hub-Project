import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {hubspotAuthenticationConfig, HubSpotAuthenticationConfig} from './hubspot.config';
import fetch from 'node-fetch';
import {DataResponse, DateSplitComplexResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {HubSpotCustomObject, HubSpotCustomProperty} from './hubspot.connector';
import {AuthorizationError, TryAgainSoonError, UnrecoverableError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {
  canSplitDateRange,
  canSplitTime,
  equallySplitDateRange,
  equallySplitTime,
} from '../../utils/split-date-range/split-date-range';
import {hubspotOauthScopes} from './hubspot.oauth_scopes';
import {admin} from '../../firebase';
import {wait} from '../../../../shared/utils/wait/wait';

export interface HubSpotAccount extends ProviderAccountDocument {
  customproperties?: Dictionary<HubSpotCustomProperty[]>;
  customObjects?: Dictionary<HubSpotCustomObject>;
  contactPersona?: Dictionary;
  dealOwners?: Dictionary;
  dealStages?: Dictionary;
  ticketStages?: Dictionary;
  contactStages?: Dictionary;
  scopes: string[];
  timezone: string;
  currency: string;
}

export class HubSpotOAuthProvider extends ConnectorGrantOAuthProvider<HubSpotAccount, HubSpotAuthenticationConfig> {
  title = 'HubSpot';
  color = {base: '#ff6f69', contrast: 'black'};

  additionalRedirectAuthFields = {
    // Warning Optional scopes should not be update it the UI app settings
    optional_scope: 'social tickets e-commerce crm.objects.custom.read',
  };

  ref: admin.database.Reference = admin.database().ref().child('requests').child('hubspot');

  constructor() {
    super('hubspot', hubspotAuthenticationConfig);
  }

  async handleAPILock(accessToken: string, endpoint: string, limit: number) {
    let timeToWait;
    const lockKey = endpoint.endsWith('/search') ? `${accessToken}_search` : `${accessToken}_account`;

    do {
      timeToWait = await this.APILockRetryTime(lockKey, limit);
      await wait(timeToWait);
    } while (timeToWait);
  }

  async APILockRetryTime(accessToken: string, count: number): Promise<number> {
    return new Promise<number>(async (resolve, reject) => {
      await this.ref.child(accessToken).transaction(lock => {
        const currentSec = Math.floor(Date.now() / 1000);
        if (lock) {
          if (currentSec === lock.sec) {
            if (lock.count < count) {
              return {sec: lock.sec, count: ++lock.count};
            } else {
              resolve(1000 - (Date.now() % 1000)); // wait the rest of the second
              return; // Abort transaction
            }
          }
        }
        return {sec: currentSec, count: 1};
      });
      resolve(0);
    });
  }

  async request(
    path: string,
    token: Token,
    type: string,
    otherParams: any = {},
    body: any = null,
    method = 'GET'
  ): Promise<DataResponse<any[]>> {
    // https://developers.hubspot.com/docs/api/usage-details#rate-limits
    // each report might have a few nested requests, but we should limit only search request's
    if (path.endsWith('/search')) {
      await this.handleAPILock(token.access_token, path, 4);
    } else {
      await this.handleAPILock(token.access_token, path, 10);
    }

    const url = this.config.apiUrl + path + '?' + this.queryString(otherParams);
    const headers = {
      authorization: 'Bearer ' + token.access_token,
      'content-type': 'application/json',
    };

    const actualBody = body ? {body: JSON.stringify(body)} : {};

    // console.info('requesting HubSpot', url, token.access_token, type, otherParams, actualBody, method);
    console.info('requesting HubSpot');
    console.info(url);
    console.info(token.access_token);
    const res = await fetch(url, {headers, ...actualBody, method});

    if (res.status === 414) {
      throw new UnrecoverableError('Request-URI Too Large'); // TODO find a solution
    }

    console.log('Status', res.status);

    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch (e) {
      console.error(e);
      console.log(text);
      throw new TryAgainSoonError('could not parse json, got html');
    }

    if ('status' in json && json.status === 'error') {
      console.error(json);
      if (
        json.message.indexOf('does not have proper permissions!') > -1 ||
        json.message.indexOf('Insufficient scopes') > -1
      ) {
        throw new AuthorizationError("Your account's hubspot plan doesn't have access to this report");
      }

      if (json.message.indexOf('You have reached your secondly limit.') > -1) {
        throw new TryAgainSoonError('Search endpoints secondly limit');
      }

      throw new Error(json.message);
    }

    // split date range - search CRM 10,000 entities limit per request
    if ((['deals', 'tickets', 'line_items'].includes(type) || type.startsWith('custom_obj_')) && json.total > 10000) {
      console.log('total entities before split', json.total);
      const dateRange: DateRange = {
        start: new Date((body as any).filterGroups[0].filters[0].value),
        end: new Date((body as any).filterGroups[0].filters[1].value),
        exclusive: true,
      };

      if (dateRange.start && dateRange.end && canSplitDateRange(dateRange)) {
        const dateRanges = equallySplitDateRange(dateRange);

        console.info('Data limit reached. Splitting request by date', dateRanges);

        return new DataResponse(
          [],
          dateRanges.map(({start, end}) => new DateSplitComplexResponse(start, end))
        );
      } else {
        if (canSplitTime(dateRange)) {
          const dateRanges = equallySplitTime(dateRange);

          console.info('Data limit reached. Splitting request by time', dateRanges);

          return new DataResponse(
            [],
            dateRanges.map(({start, end}) => new DateSplitComplexResponse(start, end))
          );
        }
        throw new Error('Investigate. Split by days or time is not enough...');
      }
    }

    // pagination
    const extras = [];
    switch (type) {
      case 'lists':
        if ('has-more' in json && json['has-more'] === true) {
          extras.push(new PaginationComplexResponse({offset: json.offset}));
        }
        break;
      case 'emails':
      case 'landing_pages_dimensions':
        if (json.offset + json.limit < json.total) {
          extras.push(new PaginationComplexResponse({offset: json.offset + json.limit}));
        }
        break;
      case 'analytics':
        if (json.offset < json.total) {
          extras.push(new PaginationComplexResponse({offset: json.offset}));
        }
    }

    // pagination CRM
    if (
      (['contacts', 'companies', 'deals', 'tickets', 'line_items'].includes(type) || type.startsWith('custom_obj_')) &&
      json.paging
    ) {
      extras.push(new PaginationComplexResponse(json.paging.next.after));
    }

    return new DataResponse(json, extras);
  }

  async account(token: Token) {
    // scopes and domain
    const accessReq = await this.request(`oauth/v1/access-tokens/${token.access_token}`, token, 'access token data');
    const access = accessReq.data as any;

    // account data
    const ownerReq = await this.request('owners/v2/owners', token, 'owners');
    const owner = (ownerReq.data as any).find((e: any) => e.email === access.user.toLowerCase());
    delete owner.portalId;

    // timezone and currency
    const meReq = await this.request('integrations/v1/me', token, 'me');
    const me = meReq.data as any;

    return {
      id: String(access.hub_id),
      name: owner.firstName + ' ' + owner.lastName + ' - ' + access.hub_domain,
      email: owner.email,
      photoURL: null,
      domain: access.hub_domain,
      scopes: access.scopes,
      timezone: me.timeZone,
      currency: me.currency,
      ...owner,
    };
  }

  async getScopes(
    accountSnapshot: FirebaseFirestore.DocumentSnapshot
  ): Promise<Dictionary<{label: string; isAuthorized: boolean}>> {
    const accountScopes: string[] = accountSnapshot.get('scopes') || []; // Property 'scopes' is an array
    return this.getAuthorizedScopes(accountScopes, hubspotOauthScopes);
  }

  getAllScopes(): string[] {
    const scopes = super.getAllScopes();

    return scopes.concat(this.additionalRedirectAuthFields.optional_scope.split(' '));
  }
}
