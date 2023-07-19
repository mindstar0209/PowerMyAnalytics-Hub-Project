import nodeFetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {TikTokAccount, TikTokSubAccount} from '../tiktok.account';
import {chunkArray} from '@pma/shared/utils/chunk-array/chunk-array';
import {clientId, tokenHost} from '../auth/tiktok.auth';
import {wait} from '@pma/shared/utils/wait/wait';
import {admin} from '@pma-functions/core/src/firebase';
import {FirebaseDatabase} from '@firebase/database-types';
import {TikTokInsightsParams} from '../connectors/tiktok/reports/_baseInsightsReports';
import {TikTokDimensionParams} from '../connectors/tiktok/reports/_baseDimensionsReport';
import * as httpErrors from 'http-errors';

export function arrayToString(arr: string[]): string {
  return `[${arr.map(f => `"${f}"`).join(',')}]`;
}

export class TikTokAPIClient {
  apiUrl = 'https://business-api.tiktok.com/open_api/v1.3/';

  static rtdb: FirebaseDatabase;

  ref: admin.database.Reference = TikTokAPIClient.rtdb.ref().child('requests').child('tiktok');

  constructor(private account: TikTokAccount, private fetch: any = nodeFetch) {} // override fetch for the API offline tests

  // 30 requests per second (all limits are per app) https://ads.tiktok.com/marketing_api/docs?rid=l4aeo3ekkob&id=1740029171730433
  async APILockRetryTime(): Promise<number> {
    return new Promise<number>(async (resolve, reject) => {
      await this.ref.transaction(lock => {
        const currentSec = Math.floor(Date.now() / 1000);
        if (lock) {
          if (currentSec === lock.sec) {
            if (lock.count < 26) {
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

  handleErrors(res: any, json: any) {
    if (!res.ok) {
      console.error('json', json);
      throw new Error(JSON.stringify(json));
    } else if (json.code !== 0) {
      console.error('json', json);
      if (json.code === 40105) {
        throw new httpErrors.Unauthorized();
      }
      // if (json.code === '40100') {
      //   // Request too frequent
      //   throw new TryAgainSoonError(json.message);
      // }
      throw new Error(`${json.code}: ${json.message}`);
    }
  }

  async request(path: string, otherParams = {}) {
    // Limit request rate
    let timeToWait;
    do {
      timeToWait = await this.APILockRetryTime();
      await wait(timeToWait);
    } while (timeToWait);
    const url = `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;

    console.info('requesting TikTok', url, this.account.token, otherParams);

    const res = await this.fetch(url, {headers: {'Access-Token': this.account.token.access_token}});
    const json = await res.json();

    this.handleErrors(res, json);

    const extras = [];
    const pageInfo = json.data.page_info;
    if (pageInfo && pageInfo.page < pageInfo.total_page) {
      extras.push(new PaginationComplexResponse({page: pageInfo.page + 1}));
    }

    return new DataResponse(json.data, extras);
  }

  async accounts(): Promise<TikTokSubAccount[]> {
    // https://ads.tiktok.com/marketing_api/docs?id=1738455508553729
    const url = `${tokenHost}open_api/v1.3/oauth2/advertiser/get?secret=${process.env
      .TIKTOK_CLIENT_SECRET!}&app_id=${clientId}`;
    const res = await this.fetch(url, {headers: {'Access-Token': this.account.token.access_token}});
    const json = await res.json();
    this.handleErrors(res, json);

    const ids = json.data.list.map((advertiser: any) => advertiser.advertiser_id);
    let advertisers: any[] = [];
    if (ids.length) {
      await Promise.all(
        chunkArray(ids, 100).map(async advertisersIdsChunk => {
          // the amount of advertiser ids per request limit to 100
          // https://ads.tiktok.com/marketing_api/docs?id=1739593083610113
          const advertisersChunkReq = await this.request('advertiser/info/', {
            advertiser_ids: arrayToString(advertisersIdsChunk),
          });

          const advertisersChunk = advertisersChunkReq.data.list;
          advertisers = advertisers.concat(advertisersChunk);
        })
      );
    }

    return advertisers.map((a: any) => ({
      id: a.advertiser_id,
      name: a.name,
      currency: a.currency,
      timezone: a.timezone,
      balance: a.balance,
    }));
  }

  async insightsReports(params: TikTokInsightsParams) {
    // https://ads.tiktok.com/marketing_api/docs?id=1740302848100353
    const req = await this.request('report/integrated/get/', params);
    return new DataResponse(req.data.list, req.extras);
  }

  async dimensionsReport(path: string, params: TikTokDimensionParams) {
    // https://ads.tiktok.com/marketing_api/docs?id=1739315828649986 campaigns dimensions
    // https://ads.tiktok.com/marketing_api/docs?id=1739314558673922 adsgroups dimensions
    // https://ads.tiktok.com/marketing_api/docs?id=1735735588640770 ads dimensions
    const req = await this.request(path, params);
    return new DataResponse(req.data.list, req.extras);
  }

  async user() {
    const res = await this.request('user/info/');
    return res.data;
  }
}
