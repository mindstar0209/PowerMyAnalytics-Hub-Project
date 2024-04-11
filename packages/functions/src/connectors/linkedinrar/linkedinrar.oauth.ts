import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {linkedinRARAuthenticationConfig, LinkedInRARAuthenticationConfig} from './linkedinrar.config';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {AuthorizationError} from '../../utils/errors/errors';
import * as express from 'express';
import {LinkedInRARReportDataConfig, LinkedInRARSubAccount} from './linkedinrar.connector';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {DateRange} from '@pma/shared/interfaces/date-range';

export interface LinkedInRARAccount extends ProviderAccountDocument {
  accounts?: LinkedInRARSubAccount[]; // this lines of code are irrelevant right now
}

export class LinkedInRAROAuthProvider extends ConnectorGrantOAuthProvider<
  LinkedInRARAccount,
  LinkedInRARAuthenticationConfig
> {
  title = 'LinkedIn Business Manager';
  color = {base: '#0077b5', contrast: 'white'};

  additionalRedirectAuthFields = {
    applications: 'businessManager',
  };

  constructor() {
    super('linkedinrar', linkedinRARAuthenticationConfig);
  }

  formatDates(dateRange: DateRange, type: string) {
    let endDate: any;
    let startDate: any;
    const day = 1000 * 3600 * 24;

    if (type === 'businessManagerAccount') {
      // The number of days must be between 30 and 366
      endDate = new Date(dateRange.end.getTime());
      startDate = new Date(dateRange.start.getTime());
      const daysDifference = (endDate - startDate) / day;
      if (daysDifference < 30) {
        startDate = new Date(dateRange.end.getTime() - 30 * day);
      } else if (daysDifference > 365) {
        // TODO split date range
        startDate = new Date(endDate.getTime() - 365 * day);
      }
    } else {
      // For campaign level metrics, the date range must be exact 365 days
      endDate = new Date(Date.now());
      startDate = new Date(endDate.getTime() - 365 * day);
    }
    const formattedStartDate = `start:(day:${startDate.getDate()},month:${
      startDate.getMonth() + 1
    },year:${startDate.getFullYear()})`;
    const formattedEndDate = `end:(day:${endDate.getDate()},month:${
      endDate.getMonth() + 1
    },year:${endDate.getFullYear()})`;

    return `(${formattedStartDate},${formattedEndDate})`;
  }

  buildParams(date: any, config: LinkedInRARReportDataConfig) {
    const dimensions =
      config.type === 'businessManagerAccount'
        ? 'List(BUSINESS_MANAGER_ACCOUNT)'
        : 'List(BUSINESS_MANAGER_ACCOUNT,ACCOUNT,CAMPAIGN_GROUP,CAMPAIGN)';
    const timeGranularity = config.type === 'businessManagerAccount' ? 'DAILY' : 'ALL';

    return {
      q: 'loggedInBusinessManagerAccount',
      dateRange: date,
      dimensions,
      timeGranularity,
      influenceLevel: 'ANY',
      attributionLookbackWindow:
        config.attributionLookBackWindow === '' ? 'LAST_180_DAYS' : config.attributionLookBackWindow,
      engagementType: config.engagementType === '' ? 'IMPRESSION' : config.engagementType,
      // account: TODO need to add this option when is available
    };
  }

  // TODO should remove when the option to ask for scopes will be available
  async getAuthorizeURL(req: express.Request, res: express.Response) {
    const redirectUri = await super.getAuthorizeURL(req, res);

    return redirectUri.replace('&scope=', '');
  }

  async request(
    path: string,
    token: Token,
    type?: string,
    otherParams: any = {},
    headers: any = {}
  ): Promise<DataResponse> {
    const queryParams = Object.keys(otherParams)
      .map(key => `${key}=${otherParams[key]}`)
      .join('&');

    const url = `${this.config.apiUrl}${path}?${queryParams}`;

    console.info('requesting LinkedInRAR', url, token, type, queryParams, headers);

    const res = await fetch(url, {
      headers: {
        authorization: 'Bearer ' + token.access_token,
        'LinkedIn-version': '202403',
        'X-RestLi-Protocol-Version': '2.0.0',
        ...headers,
      },
    });
    const json = await res.json();
    if ('serviceErrorCode' in json) {
      console.error(json);
      if (json.serviceErrorCode === 65601 || json.serviceErrorCode === 65608) {
        // Member is restricted
        throw new AuthorizationError(json.message);
      }
      throw new Error(json.message);
    }

    const extras = [];

    if ('paging' in json) {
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

  async me(token: Token) {
    return this.request('/rest/enterpriseMe', token);
  }

  async account(token: Token, organizationRef?: FirebaseFirestore.DocumentReference) {
    const account = await this.me(token);
    const contractName = account.data.contractName;
    const index = contractName.indexOf('-Business Manager');
    const id = contractName.substring(contractName.lastIndexOf('-', index - 1) + 1, index);

    return {
      id,
      name: account.data.companyName,
      email: null,
      photoURL: null,
    };
  }
}
