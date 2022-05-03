import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {ShipStationAccount, ShipStationOAuthProvider} from './shipstation.oauth';
import {pick} from 'lodash';
import {ConfigItem} from '../../../../shared/types/connector';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';
import {shipstationOrderStatuses} from './shipstation.config';
import {ReportFilters} from '../base/report/base.report';
import {toShortISO} from '../../../../shared/utils/date/date';
import {TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';

export type ShipStationType = 'customers' | 'products' | 'orders_line_items' | 'orders' | 'line_items';

export interface ShipStationReportDataConfig extends ReportDataConfig {
  type: ShipStationType;
  page?: number;
  filter?: 'create' | 'modify'
}

export class ShipStationConnector extends DataConnector<ShipStationAccount, ShipStationOAuthProvider> {
  mainKey = 'store_id';
  
  dateRangeInvariant = new Set<ShipStationType>(['products']);
  dateRangeExclusive = new Set<ShipStationType>(['orders', 'line_items']);
  noOverride = new Set<ShipStationType>(['orders', 'line_items']); // do not delete by date range, replace by key. for updated entities.

  lifetimeReporting: any = {
    customers: ['date_created', ['customer_id']]
  };

  childTables: TypedDictionary<ShipStationType, ShipStationType[]> = {
    orders_line_items: ['orders', 'line_items']
  };

  tablesPriority: ShipStationType[] = ['orders', 'line_items', 'products'];

  tablesJoin = {
    orders: {
      customers: {
        isUnique: true,
        keys: ['customer_id', 'store_id'],
      }
    },
    line_items: {
      orders: {
        isUnique: true,
        keys: ['order_id', 'store_id'],
        extra: {
          customers: {
            isUnique: true,
            keys: ['customer_id', 'store_id']
          }
        }
      },
      products: {
        isUnique: true,
        keys: ['product_id', 'store_id']
      }
    }
  };

  dataStudioConfig = {
    appsScriptId: '1V3G0Da8jdMtsROcbyAWfB2LuQRIOTfVs2bzo3uRUdhF5QjCtZFHwdWQM',
    deploymentId: 'AKfycbz4aq5dPRscW1px2LA6MvyZ7j7qO33cKeiuF6HcPc0TD_ATSOTlofwPBLUZRGGztiM',
    templateId: '98683cb2-7890-4d86-98e8-925123278c15' // TODO
  };

  reportTypes: ShipStationType[] = ['customers', 'products', 'orders_line_items', 'orders', 'line_items'];

  constructor() {
    super('shipstation', new ShipStationOAuthProvider());
    this.init();
  }

  async accountConfig(account: ShipStationAccount): Promise<ConfigItem[]> {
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
      case 'customers':
        req = await this.provider.request('customers', account.token, config.type, otherParams);
        res = req.data.customers;

        report = res.map((datum: any) => {
          const customerData: any = pick(datum, [
            'name', 'company', 'street1', 'city', 'state', 'postalCode', 'countryCode', 'phone', 'email'
          ]);

          customerData.customer_id = datum.customerId;
          customerData.date_created = toShortISO(datum.createDate);
          customerData.date_modified = toShortISO(datum.modifyDate);

          customerData.tags = datum.tags ? (datum.tags.map((t: any) => t.name)).join(',') : null;
          customerData.marketplaces = datum.marketplaceUsernames ? (datum.marketplaceUsernames.map((m: any) => m.marketplace)).join(',') : null;

          return customerData;
        });

        return new DataResponse(report, req.extras);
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
            'orderKey', 'orderStatus', 'customerId', 'orderTotal', 'amountPaid', 'taxAmount', 'shippingAmount',
            'customerNotes', 'gift', 'giftMessage', 'paymentMethod', 'requestedShippingService', 'carrierCode',
            'serviceCode', 'packageCode', 'confirmation'
          ]);

          // TODO toShortISO() ? '2022-04-20T02:43:38.2500000
          orderData.date_created = datum.createDate;
          orderData.date_modified = datum.modifyDate;
          orderData.date_paid = datum.paymentDate ? datum.paymentDate : null;
          orderData.date_shipped = datum.shipByDate ? datum.shipByDate : null;

          orderData.date = datum.orderDate;
          orderData.order_id = datum.orderId;

          return orderData;
        });

        report.line_items = res.map((order: any) => {
          const date = order.orderDate;
          const order_id = order.orderId;
          return order.items.map((item: any) => {
            const itemData: any = pick(item, [
              'lineItemKey', 'sku', 'imageUrl', 'quantity', 'unitPrice', 'taxAmount', 'shippingAmount', 'warehouseLocation',
              'productId', 'fulfillmentSku'
            ]);

            itemData.date = date;
            itemData.order_id = order_id;

            itemData.line_item_id = item.orderItemId;
            itemData.line_item_name = item.name;

            return itemData;
          });
        }).reduce((a: any[], b: any[]) => a.concat(b), []);

        return new DataResponse(report, req.extras);
      case 'products':
        req = await this.provider.request('products', account.token, config.type, otherParams);
        res = req.data.products;

        report = res.map((datum: any) => {
          const productData: any = pick(datum, [
            'sku', 'name', 'price', 'active', 'modifyDate', 'createDate', 'productType', 'internalNotes'
          ]);

          productData.product_id = datum.productId;
          return productData;
        });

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
      {[this.mainKey]: account.id, filter: 'create'},
      {[this.mainKey]: account.id, filter: 'modify'}
    ];

    return tasks;
  }
}
