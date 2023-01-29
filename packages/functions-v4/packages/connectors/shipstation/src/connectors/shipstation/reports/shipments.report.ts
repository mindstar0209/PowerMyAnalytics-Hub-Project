import {DateRange} from '@pma/shared/interfaces/date-range';
import {
  ReportDataConfig,
  ReportFilters,
} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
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

  isLive = false; // Do not allow live requests for this report
  isOverrideDb = false; // do not delete by date range, replace by key. for updated entities.

  joins = {orders_dimensions: {isUnique: true, keys: ['orderId', 'account_id']}};

  async report(account: ShipStationAccount, dateRange: DateRange, config: ShipStationShipmentsReportConfig) {
    const client = ShipStationAuth.getClient(account);

    if (config.fields) {
      return new DataResponse([]);
    }

    const shipmentsReport = await client.shipmentsReport(dateRange, config);
    return shipmentsReport.map((datum: any) => {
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

  filters(config: any): ReportFilters | undefined {
    // config could be an array (Sheets) or a string (DS)
    const status = Array.isArray(config.orderStatus) ? config.orderStatus.join(',') : config.orderStatus;
    if (!status) {
      return undefined;
    }

    const statuses = new Set(status.split(','));
    return {
      behaviorIncludeExclude: 'include',
      behaviorAndOr: 'and',
      conditions: [
        {
          field: 'orderStatus',
          operator: 'in',
          value: [...statuses],
        },
      ],
    };
  }
}
