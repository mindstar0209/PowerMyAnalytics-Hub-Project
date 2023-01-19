import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ShipStationAccount} from '../../../shipstation.account';
import {ShipStationAuth} from '../../../auth/shipstation.auth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {pick} from 'lodash';
import {ProviderAccount} from '@pma/shared/types/account';
import {Dictionary} from 'firebase-admin/lib/utils/jwt';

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

    const shipments = await client.shipmentsReport(dateRange, config);
    return shipments.map((datum: any) => {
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
    return [
      {account_id: account.id, filter: 'createDate'},
      {account_id: account.id, filter: 'shipDate'},
    ];
  }

  reportQueries(account: ProviderAccount): Dictionary[] {
    return [{account_id: account.id}];
  }
}
