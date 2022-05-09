import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {ShipStationAccount, ShipStationOAuthProvider} from './shipstation.oauth';
import {pick} from 'lodash';
import {ConfigItem} from '../../../../shared/types/connector';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';
import {shipstationOrderStatuses} from './shipstation.config';
import {ReportFilters} from '../base/report/base.report';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {accountsService} from '../../services';

export type ShipStationType = 'orders_line_items' | 'orders' | 'line_items';

export interface ShipStationReportDataConfig extends ReportDataConfig {
  type: ShipStationType;
  page?: number;
  filter?: 'order' | 'modify'
}

export class ShipStationConnector extends DataConnector<ShipStationAccount, ShipStationOAuthProvider> {

  dateRangeExclusive = new Set<ShipStationType>(['orders', 'line_items']);
  noOverride = new Set<ShipStationType>(['orders', 'line_items']); // do not delete by date range, replace by key. for updated entities.

  childTables: TypedDictionary<ShipStationType, ShipStationType[]> = {
    orders_line_items: ['orders', 'line_items']
  };

  tablesPriority: ShipStationType[] = ['orders', 'line_items'];

  tablesJoin = {
    line_items: {
      orders: {
        isUnique: true,
        keys: ['orderId', 'store_id']
      }
    }
  };

  dataStudioConfig = {
    appsScriptId: '1V3G0Da8jdMtsROcbyAWfB2LuQRIOTfVs2bzo3uRUdhF5QjCtZFHwdWQM',
    deploymentId: 'AKfycbz4aq5dPRscW1px2LA6MvyZ7j7qO33cKeiuF6HcPc0TD_ATSOTlofwPBLUZRGGztiM',
    templateId: '98683cb2-7890-4d86-98e8-925123278c15' // TODO
  };

  reportTypes: ShipStationType[] = ['orders_line_items', 'orders', 'line_items'];

  constructor() {
    super('shipstation', new ShipStationOAuthProvider());
    this.init();
  }

  async accountConfig(account: ShipStationAccount): Promise<ConfigItem[]> {
    const storesReq = await this.provider.request('stores', account.token);
    const storesRes = storesReq.data;

    const stores: Dictionary = {};
    storesRes.forEach((datum: any) => {
      stores[datum.storeId] = datum.storeName;
    });
    await accountsService.update(this.provider.id(account), {stores: stores});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'status',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: shipstationOrderStatuses.map(s => ({label: readableName(s), value: s}))
      }
    ];
  }

  async reportData(account: ShipStationAccount, dateRange: DateRange, config: ShipStationReportDataConfig): Promise<AsyncDataResponse> {
    if (config.fields) {
      return new DataResponse([]);
    }

    let req, res: any, report: any;
    const otherParams: any = {
      pageSize: 500,
      page: config.page || 1
    };

    switch (config.type) {
      case 'orders_line_items':
      case 'orders':
      case 'line_items':
        req = await this.provider.request('orders', account.token, config.type, {
          [config.filter + 'DateStart']: dateRange.start.toISOString(),
          [config.filter + 'DateEnd']: dateRange.end.toISOString(),
          ...otherParams
        });

        res = req.data.orders;
        
        report = {};
        report.orders = res.map((datum: any) => {
          const orderData: any = pick(datum, [
            'orderId', 'createDate', 'modifyDate', 'paymentDate', 'shipByDate', 'orderKey', 'orderStatus', 'customerId',
            'customerUsername', 'customerEmail', 'orderTotal', 'amountPaid', 'taxAmount', 'shippingAmount', 'customerNotes',
            'gift', 'giftMessage', 'paymentMethod', 'requestedShippingService', 'carrierCode', 'serviceCode', 'packageCode',
            'confirmation'
          ]);

          orderData.date = datum.orderDate;
          orderData.storeName = account.stores && datum.advancedOptions ? account.stores[datum.advancedOptions.storeId] : null;
          return orderData;
        });

        report.line_items = res.map((order: any) => {
          const date = order.orderDate;
          const orderId = order.orderId;
          return order.items.map((item: any) => {
            const itemData: any = pick(item, [
              'lineItemKey', 'sku', 'imageUrl', 'quantity', 'unitPrice', 'taxAmount', 'shippingAmount', 'warehouseLocation',
              'fulfillmentSku'
            ]);

            itemData.date = date;
            itemData.orderId = orderId;

            return itemData;
          });
        }).reduce((a: any[], b: any[]) => a.concat(b), []);

        return new DataResponse(report, req.extras);

      default:
        throw new Error('Must supply type');
    }
  }

  reportTypeFilter(type: ShipStationType, config: any): ReportFilters | null {
    if (type !== 'orders') {
      return null;

    } else {
      // config could be an array (Sheets) or a string (DS)
      const status = Array.isArray(config.status) ? config.status.join(',') : config.status;
      if (!status) {
        return null;
      }
      const statuses = new Set(status.split(','));
      return {
        behaviorIncludeExclude: 'include',
        behaviorAndOr: 'and',
        conditions: [
          {
            field: 'status',
            operator: 'in',
            value: [...statuses]
          }
        ]
      };
    }
  }

  queries(account: ShipStationAccount) {
    const tasks = super.queries(account);
    tasks['orders'] = [
      {[this.mainKey]: account.id, filter: 'order'},
      {[this.mainKey]: account.id, filter: 'modify'}
    ];

    return tasks;
  }
}
