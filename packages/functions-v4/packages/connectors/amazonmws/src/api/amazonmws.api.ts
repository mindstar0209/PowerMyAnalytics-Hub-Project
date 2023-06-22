import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {AmazonMwsAccount} from '../amazonmws.account';

export class AmazonMwsAPIClient {
  constructor(private account: AmazonMwsAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(account, type, method, otherParams = {}) {
    if (account.token.keys) {
      // #1663 added 2021-05-06
      throw new AuthorizationError(
        'Private developer keys are no longer allowed because of Amazon policy, Please reconnect to the account in the hub.'
      );
    }
    console.info('requesting Amazon SP', account.token, type, method, otherParams);
    const sellingPartner = this.client(account);
    let json, data;
    try {
      json = await sellingPartner.callAPI(otherParams);
    } catch (e) {
      console.error(e);
      if (
        e.message.indexOf('exceeding limit of 17 per 5 minutes') > -1 || // creating report request limit
        (type === 'reports' &&
          method === 'submit' &&
          (e.code === 'RequestThrottled' ||
            e.message === 'Request is throttled' ||
            e.message.indexOf('You exceeded your quota') > -1)) || // creating report failed because of throttling
        (type === 'finances' &&
          method === 'search' &&
          (e.code === 'RequestThrottled' ||
            e.message === 'Request is throttled' ||
            e.message.indexOf('You exceeded your quota') > -1))
      ) {
        throw new TryAgainSoonError(e.message);
      }
      if (e.OriginalError && e.OriginalError.Code === 'AccessDenied') {
        // TODO old MWS API error structure, will update when seeing it again
        throw new AuthorizationError(
          'Please ensure you have minimum required access to the Amazon Account to get data. | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/connecting-to-amazon-mws'
        ); // readable authorization error #2499
      }
      throw new Error(e.message);
    }
    const extras = [];
    let nextToken;
    switch (type) {
      case 'finances': // fees request (only shipment events)
        nextToken = json.NextToken;
        data = json.FinancialEvents.ShipmentEventList;
        json = Array.isArray(data) ? data : [data]; // if one item it is an object, not array
        if (nextToken) {
          // fees pagination
          extras.push(new PaginationComplexResponse(nextToken));
        }
        break;
    }
    return new DataResponse(json, extras);
  }

  async requestSync(account, type, method, otherParams = {}) {
    let pagination = new PaginationComplexResponse(0);
    const started = Date.now();
    let data = [];
    while (pagination) {
      if (pagination.page) {
        otherParams.query.NextToken = pagination.page;
      }
      let req;
      try {
        if ((Date.now() - started) / 1000 / 60 > 6) {
          // run sync 6 minutes and then create new run
          console.log('in before timeout');
          return new DataResponse(data, [new PaginationComplexResponse(pagination.page)]);
        }
        req = await this.request(account, type, method, otherParams);
      } catch (e) {
        if (e instanceof TryAgainSoonError) {
          console.log('in tryAgainSoon');
          return new DataResponse(data, [new PaginationComplexResponse(pagination.page)]);
        }
        throw e;
      }
      data = data.concat(req.data);
      pagination = req.extras.length > 0 ? req.extras[0] : null;
    }
    return new DataResponse(data);
  }
}
