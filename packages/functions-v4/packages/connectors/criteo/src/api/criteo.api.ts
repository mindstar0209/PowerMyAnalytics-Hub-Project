import fetch from 'node-fetch';
import {TryAgainSoonError} from '@pma-functions/shared/src/errors';
import * as httpErrors from 'http-errors';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {CriteoCampaignsReportBody} from '../connectors/criteo/reports/campaigns.report';
import {CriteoAccount} from '../criteo.account';

interface CriteoSubAccount {
  id: number;
  name: string;
}

export class CriteoAPIClient {
  private readonly accessToken: string;

  constructor(account: CriteoAccount) {
    this.accessToken = account.token.access_token;
  }

  apiUrl = 'https://api.criteo.com/';

  private async request(path: string, type: string, method?: string, body?: any, otherParams: any = {}) {
    const url = this.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting Criteo', url, this.accessToken, type, method, body, otherParams);

    let res;
    try {
      res = await fetch(url, {
        headers: {
          authorization: 'Bearer ' + this.accessToken,
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
        method,
      });
    } catch (e) {
      console.error(e);
      if (e.errno === 'ECONNRESET') {
        // try to catch fetch econnreset TODO Amit try again live
        throw new TryAgainSoonError('fetch error, econnreset');
      }
      throw new Error('Investigate unknown fetch error');
    }

    // Must trim before parsing for `type=='report'`
    const text = await res.text();
    const json = JSON.parse(text.trim());

    if ('message' in json) {
      if (json.message === 'You do not have access to this resource.') {
        throw new httpErrors.Unauthorized(
          "You do not have access to this resource. Please select role 'Business Manager' when creating the credentials."
        );
      }

      console.error(json);
      throw new httpErrors.InternalServerError(json.message);
    }

    if ('errors' in json && json.errors.length > 0) {
      // new error structure
      console.error(json);

      const error = json.errors[0];
      const errorMessage = `${error.title} - ${error.detail}`;
      if (error.type === 'authorization') {
        throw new httpErrors.Unauthorized(errorMessage);
      }
      throw new httpErrors.InternalServerError(errorMessage);
    }

    return json;
  }

  async advertisers(): Promise<CriteoSubAccount[]> {
    // https://developers.criteo.com/marketing-solutions/reference/apiportfolioget
    const advertisers: any[] = (await this.request('2023-04/advertisers/me', 'advertisers')).data;

    return advertisers.map(a => ({
      id: a.id,
      name: a.attributes.advertiserName,
    }));
  }

  async campaignsReport(body: CriteoCampaignsReportBody): Promise<DataResponse> {
    // https://developers.criteo.com/marketing-solutions/reference/getadsetreport
    const res = await this.request('2023-04/statistics/report', 'report', 'POST', body);

    return new DataResponse(res.Rows);
  }
}
