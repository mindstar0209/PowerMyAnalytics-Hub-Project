import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ShipStationAccount} from '../../../shipstation.account';
import {ShipStationAuth} from '../../../auth/shipstation.auth';
import {pick} from 'lodash';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ShipStationOrdersReport} from './orders.report';
import {ShipStationOrdersDimensionsReport} from './orders_dimensions.report';
import {ShipStationLineItemsReport} from './line_items.report';

export interface ShipStationOrdersAndLineItemsReportConfig extends ReportDataConfig {
  filter: 'orderDate' | 'modifyDate';
}

export class ShipStationOrdersAndLineItemsReport extends ConnectorReport<
  ShipStationAccount,
  ShipStationOrdersAndLineItemsReportConfig
> {
  type = 'orders_and_line_items';

  isCache = false;
  isLive = false;
  isOverrideDb = false; // do not delete by date range, replace by key. for updated entities.

  isDateRangeExclusive = true;

  children: ConnectorReport[] = [
    new ShipStationOrdersReport(),
    new ShipStationOrdersDimensionsReport(),
    new ShipStationLineItemsReport(),
  ];

  async report(
    account: ShipStationAccount,
    dateRange: DateRange,
    config: ShipStationOrdersAndLineItemsReportConfig
  ): Promise<DataResponse<{line_items: any; orders: any; orders_dimensions: any}>> {
    const client = ShipStationAuth.getClient(account);

    const report = await client.ordersReport(dateRange, config);

    const orders: any[] = [];
    const ordersDimensions: any[] = [];
    const lineItems: any[] = [];

    for (const datum of report.data) {
      const date = datum.orderDate;
      const orderId = datum.orderId;

      const orderData: any = pick(datum, ['orderTotal', 'amountPaid', 'taxAmount', 'shippingAmount']);
      orderData.date = date;
      orderData.orderId = orderId;
      orderData.total_quantity = datum.items.map((item: any) => item.quantity).reduce((a: any, b: any) => a + b, 0);
      orders.push(orderData);

      const orderDimensionsData: any = pick(datum, [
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
      orderDimensionsData.date = date;
      orderDimensionsData.orderId = orderId;
      orderDimensionsData.storeName =
        account.stores && datum.advancedOptions ? account.stores[datum.advancedOptions.storeId] : null; // resolve order related store (endpoint fetch all stores orders)
      orderDimensionsData.recipient = datum.shipTo.name;

      ordersDimensions.push(orderDimensionsData);

      datum.items.map((item: any) => {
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

        lineItems.push(itemData);
      });
    }
    return new DataResponse(
      {
        orders: orders,
        orders_dimensions: ordersDimensions,
        line_items: lineItems,
      },
      report.extras
    );
  }

  queries(account: ShipStationAccount): Dictionary[] {
    return [
      {account_id: account.id, filter: 'orderDate'},
      {account_id: account.id, filter: 'modifyDate'},
    ];
  }

  reportQueries(account: ShipStationAccount): Dictionary[] {
    return [];
  }
}
