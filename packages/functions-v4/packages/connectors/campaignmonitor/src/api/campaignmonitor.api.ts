import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {CampaignMonitorAccount} from '../campaignmonitor.account';

export class CampaignMonitorAPIClient {
  constructor(private account: CampaignMonitorAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, type, otherParams = {}) {
    const reqUrl = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);
    console.info('Requesting Campaign Monitor', reqUrl, token, type, otherParams);
    let headers = {};
    if (token.apiKey) {
      // Client Credentials
      headers = {authorization: 'Basic ' + (0, base64_1.base64encode)(`${token.apiKey}:x`)};
    } else {
      // User Grant
      headers = {authorization: 'Bearer ' + token.access_token};
    }
    const res = await fetch(reqUrl, {headers});
    const json = await res.json();
    if (!res.ok) {
      console.error(json);
      const errorDetails = json.Code + ': ' + json.Message;
      if (
        json.Message === 'Revoked OAuth Token' || // User Grant
        json.Message === 'Must supply a valid HTTP Basic Authorization header'
      ) {
        // Client Credentials
        throw new AuthorizationError(errorDetails);
      }
      throw new Error(errorDetails);
    }
    return json;
  }
}
