import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {ShipStationAccount} from '../shipstation.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';
import {ShipStationShipmentsReportConfig} from '../connectors/shipstation/reports/shipments.report';
import {ShipStationOrdersLineItemsReportConfig} from '../connectors/shipstation/reports/orders_line_items.report';

export class ShipStationAPIClient {
  constructor(private account: ShipStationAccount) {}

  apiUrl = 'https://ssapi.shipstation.com/';

  async request(path: string, otherParams: any = {}) {
    const token = this.account.token;
    const url = this.apiUrl + path + '?' + new URLSearchParams(otherParams);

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

  me() {
    return this.request('users');
  }

  async stores(): Promise<Dictionary> {
    const req = await this.request('stores');
    const res = req.data;

    const stores: Dictionary = {};
    res.map((datum: any) => {
      stores[datum.storeId] = datum.storeName;
    });

    return stores;
  }

  async shipmentsReport(dateRange: DateRange, config: ShipStationShipmentsReportConfig) {
    const params = {
      pageSize: 500,
      page: config.page || 1,
    };
    const req = await this.request('shipments', {
      [config.filter + 'Start']: toShortISO(dateRange.start),
      [config.filter + 'End']: toShortISO(dateRange.end),
      ...params,
    });
    // fs.writeFileSync('./src/connectors/shipstation/reports/test-assets/shipmentsReport.json', JSON.stringify(req));

    return new DataResponse(req.data.shipments, req.extras);
  }

  async ordersAndLineItemsReport(dateRange: DateRange, config: ShipStationOrdersLineItemsReportConfig) {
    const params = {
      pageSize: 500,
      page: config.page || 1,
    };
    const req = await this.request('orders', {
      [config.filter + 'Start']: toShortISO(dateRange.start),
      [config.filter + 'End']: toShortISO(dateRange.end),
      ...params,
    });
    // fs.writeFileSync('./src/connectors/shipstation/reports/tests-assets/ordersLineItemsReport.json' ,JSON.stringify(req.data));

    return new DataResponse(req.data.orders, req.extras);
  }
}
