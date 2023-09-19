import nodeFetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {SnapchatAccount, SnapchatSubAccount} from '../snapchat.account';
import {admin} from '@pma-functions/core/src/firebase';
import {FirebaseDatabase} from '@firebase/database-types';
import {wait} from '@pma/shared/utils/wait/wait';
import * as httpErrors from 'http-errors';

export class SnapchatAPIClient {
  apiUrl = 'https://adsapi.snapchat.com/v1/';
  static rtdb: FirebaseDatabase;
  ref: admin.database.Reference = SnapchatAPIClient.rtdb.ref().child('requests').child('snapchat');

  constructor(private account: SnapchatAccount, private fetch: any = nodeFetch) {}
  async APILockRetryTime(): Promise<number> {
    return new Promise<number>(async (resolve, reject) => {
      await this.ref.transaction(lock => {
        const currentSec = Math.floor(Date.now() / 1000);
        if (lock) {
          if (currentSec === lock.sec) {
            if (lock.count < 100) {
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

  private async request(path: string, otherParams = {}, isPaging = false): Promise<DataResponse> {
    //lock, app rate limit is 100 requests per second.
    let timeToWait;
    do {
      timeToWait = await this.APILockRetryTime();
      await wait(timeToWait);
    } while (timeToWait);
    const reqUrl = isPaging ? path : `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;
    console.info('Requesting Snapchat', reqUrl, this.account.token, otherParams);
    const res = await this.fetch(reqUrl, {headers: {authorization: `Bearer ${this.account.token.access_token}`}});

    let json;
    if (!res || !res.ok) {
      try {
        json = await res.json();
      } catch (e) {
        if (res.status == 401) throw new httpErrors.Unauthorized();
        throw new Error(`${res.status}: ${res.statusText}`);
      }
      console.error(json);
      if (json.error_code) {
        // weird non-standard error
        throw new Error(`${json.error_code}: ${json.display_message}, ${json.debug_message}`);
      }
      if (json.code && json.message) throw new Error(`${json.code}: ${json.message}`);
      else throw new Error(`Invalid json object : ${json}`);
    }
    json = await res.json();
    // pagination
    const extras = [];
    if (json.paging && json.paging.next_link) {
      console.log('in pagination');
      extras.push(new PaginationComplexResponse(json.paging.next_link));
    }

    return new DataResponse(json, extras);
  }

  private async requestSync(path: string, type: string, otherParams = {}) {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];

    while (pagination) {
      const response: DataResponse = await this.request(pagination.page || path, otherParams, Boolean(pagination.page));
      data = data.concat(response.data[type]);
      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async me() {
    // https://marketingapi.snapchat.com/docs/#get-authenicated-user
    return await this.request('me');
  }

  async getStatsReport(ad_account: string, otherParams: any) {
    // https://marketingapi.snapchat.com/docs/#get-ad-account-stats
    const req = await this.request(`adaccounts/${ad_account}/stats`, otherParams);

    return new DataResponse(req.data);
  }

  private async requestReports(type: string, page: string | undefined, ad_account: string) {
    const req = await this.request(page || `adaccounts/${ad_account}/${type}`, {limit: 1000}, Boolean(page));

    return new DataResponse(req.data[type]);
  }

  async getCreativesReport(page: string | undefined, ad_account: string) {
    // https://marketingapi.snapchat.com/docs/#get-all-creatives
    const req = await this.requestReports('creatives', page, ad_account);

    return new DataResponse(req.data, req.extras);
  }

  async getCampaignsReport(page: string | undefined, ad_account: string) {
    // https://marketingapi.snapchat.com/docs/#get-all-campaigns
    const req = await this.requestReports('campaigns', page, ad_account);

    return new DataResponse(req.data, req.extras);
  }

  async getAdsReport(page: string | undefined, ad_account: string) {
    // https://marketingapi.snapchat.com/docs/#get-all-ads-under-a-campaign
    const req = await this.requestReports('ads', page, ad_account);

    return new DataResponse(req.data, req.extras);
  }

  async adsquadsReport(page: string | undefined, ad_account: string) {
    // https://marketingapi.snapchat.com/docs/#get-all-ad-squads-under-a-campaign
    const req = await this.requestReports('adsquads', page, ad_account);

    return new DataResponse(req.data, req.extras);
  }

  async getActiveAccounts(): Promise<SnapchatSubAccount[]> {
    // https://marketingapi.snapchat.com/docs/#get-all-organizations
    const organizationsReq = await this.request('me/organizations');

    const organizations = organizationsReq.data.organizations;

    const reducedOrganizations = organizations.map((org: any) => ({
      organization_id: org.organization.id,
      organization_name: org.organization.name,
    }));

    const accounts: any = await Promise.all(
      reducedOrganizations.map(async (org: any) => {
        // https://marketingapi.snapchat.com/docs/#get-a-specific-organization
        const adAccounts = await this.requestSync(`organizations/${org.organization_id}/adaccounts`, 'adaccounts', {
          limit: 1000,
        });
        return adAccounts
          .filter(a => a.adaccount.status === 'ACTIVE')
          .map(account => {
            return {
              ...org,
              ...account.adaccount,
            };
          });
      })
    );

    return accounts.flat();
  }
}
