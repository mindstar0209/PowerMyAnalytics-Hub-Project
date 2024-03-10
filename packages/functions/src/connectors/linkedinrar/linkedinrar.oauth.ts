import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {linkedinRARAuthenticationConfig, LinkedInRARAuthenticationConfig} from './linkedinrar.config';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {AuthorizationError} from '../../utils/errors/errors';
import * as express from 'express';
import {builtParams, formatDates, LinkedInRARReportDataConfig, LinkedInRARSubAccount} from './linkedinrar.connector';
import * as fs from 'fs';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {DateRange} from '@pma/shared/interfaces/date-range';

export interface LinkedInRARAccount extends ProviderAccountDocument {
  accounts?: LinkedInRARSubAccount[]; // TODO
}

export class LinkedInRAROAuthProvider extends ConnectorGrantOAuthProvider<
  LinkedInRARAccount,
  LinkedInRARAuthenticationConfig
> {
  title = 'LinkedIn RAR';
  color = {base: '#0077b5', contrast: 'white'};

  additionalRedirectAuthFields = {
    applications: 'businessManager',
  };

  constructor() {
    super('linkedinrar', linkedinRARAuthenticationConfig);
  }

  // TODO should remove when the option to ask for scopes will be available
  async getAuthorizeURL(req: express.Request, res: express.Response) {
    const redirectUri = await super.getAuthorizeURL(req, res);

    return redirectUri.replace('&scope=', '');
  }

  // support regular pagination for non-report entities
  async requestSync(
    path: string,
    token: Token,
    type: string,
    otherParams: any = {},
    headers: any = {}
  ): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(0);
    let data: any[] = [];
    while (pagination) {
      const req: DataResponse = await this.request(path, token, type, pagination.page || otherParams, headers);
      const response = req.data;
      data = data.concat(response.elements);

      pagination = req.extras.length > 0 ? (req.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async request(
    path: string,
    token: Token,
    type: string,
    otherParams: any = {},
    headers: any = {}
  ): Promise<DataResponse> {
    const other_params = Object.keys(otherParams)
      .map(key => `${key}=${otherParams[key]}`)
      .join('&');

    const url = `${this.config.apiUrl}${path}?${other_params}`;

    console.info('requesting LinkedInRAR', url, token, type, other_params, headers);

    const res = await fetch(url, {
      headers: {
        authorization: 'Bearer ' + token.access_token,
        'LinkedIn-version': '202311',
        'X-RestLi-Protocol-Version': '2.0.0',
        ...headers,
      },
    });
    const json = await res.json();
    fs.writeFileSync('./playgroundRunResult.json', JSON.stringify(json));
    if ('serviceErrorCode' in json) {
      console.error(json);
      if (json.serviceErrorCode === 65601 || json.serviceErrorCode === 65608) {
        // Member is restricted
        throw new AuthorizationError(json.message);
      }
      throw new Error(json.message);
    }

    const extras = [];
    if ('metadata' in json) {
      if (json.metadata.nextPageToken) {
        console.log('in nexPageToken pagination');
        otherParams.pageToken = json.metadata.nextPageToken;

        extras.push(new PaginationComplexResponse(otherParams));
      }
    } else if ('paging' in json) {
      if (json.elements.length === json.paging.count) {
        // regular pagination
        console.log('in pagination');
        otherParams.count = json.paging.count;
        otherParams.start = json.paging.start + json.paging.count;

        extras.push(new PaginationComplexResponse(otherParams));
      }
    }

    return new DataResponse(json, extras);
  }

  async getId(token: Token) {
    const dateRange: DateRange = {
      start: new Date(Date.now()),
      end: new Date(Date.now()),
    };
    const config = {type: 'campaign'} as LinkedInRARReportDataConfig;
    const date = formatDates(dateRange, config.type);
    const otherParams = builtParams(date, config);

    const req = await this.request('/rest/revenueAttributionMetrics', token, 'campaign', {
      ...otherParams,
    });
    const res = req.data.elements[0].groupByValues[0].businessManagerAccount;
    return res.substring(res.lastIndexOf(':') + 1);
  }

  async account(token: Token, organizationRef?: FirebaseFirestore.DocumentReference) {
    // TODO should force LInkedIn to provide us some relevant endpoints
    const numberId = await this.getId(token);
    return {
      id: numberId,
      name: 'null',
      email: null,
      photoURL: null,
    };
  }
}
