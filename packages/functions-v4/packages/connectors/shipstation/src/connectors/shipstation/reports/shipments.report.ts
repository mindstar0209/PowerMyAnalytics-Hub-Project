import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ShipStationAccount} from '../../../shipstation.account';
import {ShipStationAuth} from '../../../auth/shipstation.auth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {pick} from 'lodash';

export interface ShipStationShipmentsReportConfig extends ReportDataConfig {
  filter: 'shipDate' | 'createDate';
}

export class ShipStationShipmentsReport extends ConnectorReport<ShipStationAccount, ShipStationShipmentsReportConfig> {
  type = 'shipments';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {orders_dimensions: {isUnique: true, keys: ['orderId', 'account_id']}};

  async report(account: ShipStationAccount, dateRange: DateRange, config: ShipStationShipmentsReportConfig) {
    const client = ShipStationAuth.getClient(account);

    if (config.fields) {
      return new DataResponse([]);
    }

    const req = await client.shipmentsReport(dateRange, config);
    return req.map((datum: any) => {
      const shipmentData = pick(datum, [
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
  }

  queries(account: ShipStationAccount) {
    const tasks = [
      {['account_id']: account.id, filter: 'createDate'},
      {['account_id']: account.id, filter: 'shipDate'},
    ];
    return tasks;
  }
}
