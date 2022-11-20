import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {ShipStationAccount, ShipStationOAuthProvider} from './shipstation.oauth';
import {pick} from 'lodash';
import {ConfigItem} from '../../../../shared/types/connector';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';
import {shipstationOrderStatuses} from './shipstation.config';
import {ReportFilter} from '../../../../shared/types/filter/filter';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {accountsService} from '../../services';
import {Token} from 'simple-oauth2';
import {toShortISO} from '../../../../shared/utils/date/date';

export type ShipStationType = 'orders_line_items' | 'orders' | 'orders_dimensions' | 'line_items' | 'shipments';

export interface ShipStationReportDataConfig extends ReportDataConfig {
  type: ShipStationType;
  page?: number;
  filter?: 'orderDate' | 'modifyDate' | 'shipDate' | 'createDate';
}

export class ShipStationConnector extends DataConnector<ShipStationAccount, ShipStationOAuthProvider> {
  dateRangeExclusive = new Set<ShipStationType>(['orders_line_items']);
  noOverride = new Set<ShipStationType>(['orders', 'orders_dimensions', 'line_items', 'shipments']); // do not delete by date range, replace by key. for updated entities.

  childTables: TypedDictionary<ShipStationType, ShipStationType[]> = {
    orders_line_items: ['orders', 'orders_dimensions', 'line_items'],
  };

  tablesJoin = {
    orders: {
      orders_dimensions: {
        isUnique: true,
        keys: ['orderId', this.mainKey],
      },
    },
    line_items: {
      orders_dimensions: {
        isUnique: true,
        keys: ['orderId', this.mainKey],
      },
    },
    shipments: {
      orders_dimensions: {
        isUnique: true,
        keys: ['orderId', this.mainKey],
      },
    },
  };

  dataStudioConfig = {
    appsScriptId: '1V3G0Da8jdMtsROcbyAWfB2LuQRIOTfVs2bzo3uRUdhF5QjCtZFHwdWQM',
    deploymentId: 'AKfycbz4aq5dPRscW1px2LA6MvyZ7j7qO33cKeiuF6HcPc0TD_ATSOTlofwPBLUZRGGztiM',
    templateId: 'b7a4057a-741b-4f59-88db-8982e822f7f4',
  };

  reportTypes: ShipStationType[] = ['orders_line_items', 'orders', 'orders_dimensions', 'line_items', 'shipments'];

  constructor() {
    super('shipstation', new ShipStationOAuthProvider());
    this.init();
  }

  async stores(token: Token): Promise<Dictionary> {
    const req = await this.provider.request('stores', token);
    const res = req.data;

    const stores: Dictionary = {};
    res.map((datum: any) => {
      stores[datum.storeId] = datum.storeName;
    });

    return stores;
  }

  async accountConfig(account: ShipStationAccount): Promise<ConfigItem[]> {
    const stores = await this.stores(account.token);
    await accountsService.update(this.provider.id(account), {stores});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'orderStatus',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: shipstationOrderStatuses.map(s => ({label: readableName(s), value: s})),
      },
    ];
  }

  async reportData(
    account: ShipStationAccount,
    dateRange: DateRange,
    config: ShipStationReportDataConfig
  ): Promise<AsyncDataResponse> {
    if (config.fields) {
      return new DataResponse([]);
    }

    let req, res: any, report: any;
    const otherParams: any = {
      pageSize: 500,
      page: config.page || 1,
    };

    switch (config.type) {
      case 'orders_line_items':
      case 'orders':
      case 'orders_dimensions':
      case 'line_items':
        req = await this.provider.request('orders', account.token, config.type, {
          [config.filter + 'Start']: toShortISO(dateRange.start),
          [config.filter + 'End']: toShortISO(dateRange.end),
          ...otherParams,
        });

        res = req.data.orders;

        report = {};
        report.orders = res.map((datum: any) => {
          const orderData: any = pick(datum, ['orderId', 'orderTotal', 'amountPaid', 'taxAmount', 'shippingAmount']);

          orderData.date = datum.orderDate;
          orderData.total_quantity = datum.items
            .map((item: any) => item.quantity)
            .reduce((a: number, b: number) => a + b, 0);
          return orderData;
        });

        report.orders_dimensions = res.map((datum: any) => {
          const orderDimensionsData: any = pick(datum, [
            'orderId',
            'orderNumber',
            'createDate',
            'modifyDate',
            'paymentDate',
            'shipByDate',
            'orderKey',
            'orderStatus',
            'customerUsername',
            'customerEmail',
            'customerNotes',
            'gift',
            'giftMessage',
            'paymentMethod',
            'requestedShippingService',
            'carrierCode',
            'serviceCode',
            'packageCode',
            'confirmation',
          ]);

          orderDimensionsData.date = datum.orderDate;
          orderDimensionsData.storeName =
            account.stores && datum.advancedOptions ? account.stores[datum.advancedOptions.storeId] : null; // resolve order related store (endpoint fetch all stores orders)
          orderDimensionsData.recipient = datum.shipTo.name;
          return orderDimensionsData;
        });

        report.line_items = res
          .map((order: any) => {
            const date = order.orderDate;
            const orderId = order.orderId;
            return order.items.map((item: any) => {
              const itemData: any = pick(item, [
                'orderItemId',
                'lineItemKey',
                'sku',
                'name',
                'imageUrl',
                'quantity',
                'productId',
                'unitPrice',
                'warehouseLocation',
                'fulfillmentSku',
              ]);

              itemData.date = date;
              itemData.orderId = orderId;

              itemData.line_item_tax = item.taxAmount;
              itemData.line_item_shipping = item.shippingAmount;
              return itemData;
            });
          })
          .reduce((a: any[], b: any[]) => a.concat(b), []);

        return new DataResponse(report, req.extras);
      case 'shipments':
        req = await this.provider.request('shipments', account.token, config.type, {
          [config.filter + 'Start']: toShortISO(dateRange.start),
          [config.filter + 'End']: toShortISO(dateRange.end),
          ...otherParams,
        });

        res = req.data.shipments;
        report = res.map((datum: any) => {
          const shipmentData: any = pick(datum, [
            'shipmentId',
            'createDate',
            'shipDate',
            'shipmentCost',
            'insuranceCost',
            'trackingNumber',
            'isReturnLabel',
            'batchNumber',
            'shipTo',
            'packageCode',
            'carrierCode',
            'serviceCode',
            'confirmation',
          ]);

          return {
            date: datum.shipDate,
            orderId: datum.orderId,
            shipment: shipmentData,
          };
        });
        return new DataResponse(report, req.extras);

      default:
        throw new Error('Must supply type');
    }
  }

  reportTypeFilter(type: ShipStationType, config: any): ReportFilter | null {
    if (type !== 'orders' && type !== 'line_items' && type !== 'shipments') {
      return null;
    } else {
      // config could be an array (Sheets) or a string (DS)
      const status = Array.isArray(config.orderStatus) ? config.orderStatus.join(',') : config.orderStatus;
      if (!status) {
        return null;
      }
      const statuses = new Set(status.split(','));
      return {
        conditionGroups: [
          {
            includeExclude: 'include',
            conditions: [
              {
                field: 'orderStatus',
                operator: 'in',
                value: [...statuses],
              },
            ],
          },
        ],
      };
    }
  }

  queries(account: ShipStationAccount) {
    const tasks = super.queries(account);
    tasks['orders_line_items'] = [
      {[this.mainKey]: account.id, filter: 'orderDate'},
      {[this.mainKey]: account.id, filter: 'modifyDate'},
    ];
    tasks['shipments'] = [
      {[this.mainKey]: account.id, filter: 'createDate'},
      {[this.mainKey]: account.id, filter: 'shipDate'},
    ];

    return tasks;
  }
}
