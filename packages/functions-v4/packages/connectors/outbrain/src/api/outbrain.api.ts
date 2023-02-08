import fetch from 'node-fetch';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {OutbrainAccount, OutbrainSubAccount} from '../outbrain.account';

export class OutbrainAPIClient {
  apiUrl = 'https://api.outbrain.com/amplify/v0.1/';

  constructor(private account: OutbrainAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path: string, otherParams = {}) {
    const reqUrl = `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;
    console.info('requesting Outbrain', reqUrl, this.account.token.access_token, otherParams);
    const res = await fetch(reqUrl, {
      headers: {
        'OB-TOKEN-V1': this.account.token.access_token,
      },
    });
    const json = await res.json();
    if (!res.ok) {
      console.error(json);
      if (res.status === 429) {
        // Number of Reports requests for Marketer exceeded rate limit - 10 report requests per minute
        throw new httpErrors.TooManyRequests(
          json.message + " Please wait 1 minute and retry. If it didn't help please backfill this date range"
        );
      }
      if ('errorMessage' in json) {
        if (json.errorMessage === 'Unauthorized') {
          throw new httpErrors.Unauthorized(json.moreInfo);
        }
        throw new Error(json.errorMessage + ' - ' + json.moreInfo);
      }
      throw new Error(JSON.stringify(json));
    }
    // pagination
    const extras: any[] = [];
    // const nextOffset = otherParams.offset + otherParams.limit;
    // switch (type) {
    //   case 'report':
    //     if (json.campaignResults.find((e: any) => e.totalResults > nextOffset)) {
    //       console.info('in pagination');
    //       extras.push(new PaginationComplexResponse(nextOffset));
    //     }
    //     break;
    //   case 'report_content':
    //     if (json.totalResults > nextOffset) {
    //       console.info('in pagination');
    //       extras.push(new PaginationComplexResponse(nextOffset));
    //     }
    //     break;
    //   case 'campaigns':
    //     if (json.totalCount > nextOffset) {
    //       console.info('in pagination');
    //       extras.push(new PaginationComplexResponse(nextOffset));
    //     }
    // }
    return new DataResponse(json, extras);
  }

  async marketers(): Promise<OutbrainSubAccount[]> {
    const req = await this.request('marketers');
    const marketers = req.data.marketers;

    return await Promise.all(
      marketers
        .filter((marketer: any) => marketer.enabled)
        .map(async (marketer: any) => {
          // Build custom conversions for account
          const customConversionsArray = (await this.request(`marketers/${marketer.id}/conversionEvents`)).data
            .conversionEvents;
          const customConversions = (customConversionsArray || []).map((c: any) => c.name);

          return {
            id: marketer.id,
            name: marketer.name,
            custom: customConversions,
          };
        })
    );
  }

  async campaigns(marketerId: string, page?: number) {
    const req = await this.request(`marketers/${marketerId}/campaigns`, {page, limit: 50});
    return new DataResponse(req.data.campaigns, req.extras);
  }
}
