import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {SnapchatAccount, SnapchatSubAccount} from '../snapchat.account';
import {admin} from '@pma-functions/core/src/firebase';
import {FirebaseDatabase} from '@firebase/database-types';
import {wait} from '@pma/shared/utils/wait/wait';
import fetch from 'node-fetch';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {MAX_API_CALLS_PER_SEC} from '../connectors/snapchat/constants';

export class SnapchatAPIClient {
  apiUrl = 'https://adsapi.snapchat.com/v1/';

  static rtdb: FirebaseDatabase;

  ref: admin.database.Reference = SnapchatAPIClient.rtdb.ref().child('requests').child('snapchat') as any;

  constructor(private account: SnapchatAccount) {}

  async APILockRetryTime(): Promise<number> {
    return new Promise<number>(async (resolve, reject) => {
      await this.ref.transaction(lock => {
        const currentSec = Math.floor(Date.now() / 1000);
        if (lock) {
          if (currentSec === lock.sec) {
            if (lock.count < MAX_API_CALLS_PER_SEC) {
              return {sec: lock.sec, count: ++lock.count};
            } else {
              resolve(MAX_API_CALLS_PER_SEC * 10 - (Date.now() % 1000)); // wait the rest of the second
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

    const res = await fetch(reqUrl, {headers: {authorization: `Bearer ${this.account.token.access_token}`}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      if (json.error_code) {
        // weird non-standard error
        throw new Error(`${json.error_code}: ${json.display_message}, ${json.debug_message}`);
      }
      throw new Error(json.code + ': ' + json.message);
    }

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
    const account = await this.request('me');

    return account.data.me;
  }

  async accounts(): Promise<SnapchatSubAccount[]> {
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

    return flatArrayList(accounts);
  }

  async stats(ad_account: string, otherParams: any) {
    // https://marketingapi.snapchat.com/docs/#get-ad-account-stats
    const req = await this.request(`adaccounts/${ad_account}/stats`, otherParams);

    return new DataResponse(req.data);
  }

  async requestReports(type: string, ad_account: string, page?: string) {
    const req = await this.request(page || `adaccounts/${ad_account}/${type}`, {limit: 1000}, Boolean(page));

    return new DataResponse(req.data[type], req.extras);
  }
}
