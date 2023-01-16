import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ShipStationAccount} from '../../../shipstation.account';
// import {ShipStationAuth} from '../../../auth/shipstation.auth';

export type ShipStationLineItemsReportConfig = ReportDataConfig;

export class ShipStationLineItemsReport extends ConnectorReport<ShipStationAccount, ShipStationLineItemsReportConfig> {
  type = 'line_items';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {orders_dimensions: {isUnique: true, keys: ['orderId', 'account_id']}};

  async report(account: ShipStationAccount, dateRange: DateRange, config: ShipStationLineItemsReportConfig) {
    // const client = ShipStationAuth.getClient(account);

    // TODO
    /*
            if (config.fields) {
            return new DataResponse([]);
        }
        let req, res, report;
        const otherParams = {
            pageSize: 500,
            page: config.page || 1,
        };
        switch (config.type) {
            case 'orders_line_items':
            case 'orders':
            case 'orders_dimensions':
            case 'line_items':
                req = await this.provider.request('orders', account.token, config.type, Object.assign({ [config.filter + 'Start']: (0, date_1.toShortISO)(dateRange.start), [config.filter + 'End']: (0, date_1.toShortISO)(dateRange.end) }, otherParams));
                res = req.data.orders;
                report = {};
                report.orders = res.map((datum) => {
                    const orderData = (0, lodash_1.pick)(datum, ['orderId', 'orderTotal', 'amountPaid', 'taxAmount', 'shippingAmount']);
                    orderData.date = datum.orderDate;
                    orderData.total_quantity = datum.items
                        .map((item) => item.quantity)
                        .reduce((a, b) => a + b, 0);
                    return orderData;
                });
                report.orders_dimensions = res.map((datum) => {
                    const orderDimensionsData = (0, lodash_1.pick)(datum, [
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
                    .map((order) => {
                    const date = order.orderDate;
                    const orderId = order.orderId;
                    return order.items.map((item) => {
                        const itemData = (0, lodash_1.pick)(item, [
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
                    .reduce((a, b) => a.concat(b), []);
                return new DataResponse(report, req.extras);
            case 'shipments':
                req = await this.provider.request('shipments', account.token, config.type, Object.assign({ [config.filter + 'Start']: (0, date_1.toShortISO)(dateRange.start), [config.filter + 'End']: (0, date_1.toShortISO)(dateRange.end) }, otherParams));
                res = req.data.shipments;
                report = res.map((datum) => {
                    const shipmentData = (0, lodash_1.pick)(datum, [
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

    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: ShipStationAccount) {
    // TODO
    /*
            const tasks = super.queries(account);
        tasks['orders_line_items'] = [
            { [this.mainKey]: account.id, filter: 'orderDate' },
            { [this.mainKey]: account.id, filter: 'modifyDate' },
        ];
        tasks['shipments'] = [
            { [this.mainKey]: account.id, filter: 'createDate' },
            { [this.mainKey]: account.id, filter: 'shipDate' },
        ];
        return tasks;

    */
    return [];
  }
}
