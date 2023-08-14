import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {HubspotAccount} from '../hubspot.account';

export class HubspotAPIClient {
  constructor(private account: HubspotAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, type, otherParams = {}, body = null, method = 'GET') {
    if (type.startsWith('custom_obj_')) {
      // lock, 4 requests per second per authentication token.
      let timeToWait;
      do {
        timeToWait = await this.APILockRetryTime(token.access_token);
        await (0, wait_1.wait)(timeToWait);
      } while (timeToWait);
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
    const res = await fetch(url, Object.assign(Object.assign({headers}, actualBody), {method}));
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
      const dateRange = {
        start: new Date(body.filterGroups[0].filters[0].value),
        end: new Date(body.filterGroups[0].filters[1].value),
        exclusive: true,
      };
      if (dateRange.start && dateRange.end && (0, split_date_range_1.canSplitDateRange)(dateRange)) {
        const dateRanges = (0, split_date_range_1.equallySplitDateRange)(dateRange);
        console.info('Data limit reached. Splitting request by date', dateRanges);
        return new DataResponse(
          [],
          dateRanges.map(({start, end}) => new DateSplitComplexResponse(start, end))
        );
      } else {
        if ((0, split_date_range_1.canSplitTime)(dateRange)) {
          const dateRanges = (0, split_date_range_1.equallySplitTime)(dateRange);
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
}
