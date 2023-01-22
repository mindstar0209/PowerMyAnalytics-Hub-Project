import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {ShipStationAccount} from '../shipstation.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';

export class ShipStationAPIClient {
  constructor(private account: ShipStationAccount) {}

  apiUrl = 'https://ssapi.shipstation.com/';

  private async request(path: string, otherParams: any = {}) {
    const token = this.account.token;
    const url = `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;

    console.info('requesting ShipStation', url, token, otherParams);

    const res = await fetch(url, {
      headers: {Authorization: `Basic ${token.authorization}`},
    });

    if (res.status === 401) {
      throw new httpErrors.Unauthorized(res.statusText);
    }

    const json = await res.json();

    if (json.Message && json.Message.indexOf('error') !== -1) {
      console.error(`${json.Message} - ${json.ExceptionMessage}`);
      throw new Error(json.Message);
    }

    // pagination
    const extras = [];
    const totalPages = Number(json.pages);
    if (otherParams.page < totalPages) {
      extras.push(new PaginationComplexResponse(otherParams.page + 1));
    }

    return new DataResponse(json, extras);
  }

  async users() {
    return (await this.request('users')).data;
  }

  async buildStores(): Promise<Dictionary> {
    const stores = await this.request('stores');

    const storesData: Dictionary = {};
    for (const store of stores.data) {
      storesData[store.storeId] = store.storeName;
    }

    return storesData;
  }

  async getReport(type: string, dateRange: DateRange, config: any) {
    const params = {
      pageSize: 500,
      page: config.page || 1,
    };
    const req = await this.request(type, {
      [config.filter + 'Start']: toShortISO(dateRange.start),
      [config.filter + 'End']: toShortISO(dateRange.end),
      ...params,
    });
    const res = req.data[type];

    return new DataResponse(res, req.extras);
  }
}
