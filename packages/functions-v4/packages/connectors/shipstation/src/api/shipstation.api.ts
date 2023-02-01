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

  async user() {
    const usersReq = await this.request('users');
    const users = usersReq.data;

    // several accounts can present and partner account is usually the last in the array
    return users[users.length - 1];
  }

  async stores(): Promise<Dictionary> {
    const storesReq = await this.request('stores');

    const stores: Dictionary = {};
    for (const store of storesReq.data) {
      stores[store.storeId] = store.storeName;
    }

    return stores;
  }

  private async getReport(path: string, dateRange: DateRange, config: any) {
    const params = {
      pageSize: 500,
      page: config.page || 1,
    };
    return await this.request(path, {
      [config.filter + 'Start']: toShortISO(dateRange.start),
      [config.filter + 'End']: toShortISO(dateRange.end),
      ...params,
    });
  }

  async shipmentsReport(dateRange: DateRange, config: any) {
    const shipments = await this.getReport('shipments', dateRange, config);

    return new DataResponse(shipments.data.shipments, shipments.extras);
  }

  async ordersReport(dateRange: DateRange, config: any) {
    const orders = await this.getReport('orders', dateRange, config);

    return new DataResponse(orders.data.orders, orders.extras);
  }
}
