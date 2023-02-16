import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {ConfigItem} from '@pma/shared/types/connector';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {ReportFilters} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export const bigCommerceOrderStatuses = [
  'Pending',
  'Awaiting Payment',
  'Awaiting Fulfillment',
  'Awaiting Shipment',
  'Awaiting Pickup',
  'Partially Shipped',
  'Completed',
  'Shipped',
  'Cancelled',
  'Declined',
  'Refunded',
  'Disputed',
  'Manual Verification Required',
  'Partially Refunded',
];

export class BigCommerceConnectorConfig extends ConnectorConfig {
  async config(account: BigCommerceAccount) {
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'status',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: [{label: '>> Completed and Pending (Recommended)', value: 'Completed,Pending'}].concat(
          bigCommerceOrderStatuses.map(s => ({
            label: readableName(s),
            value: s,
          }))
        ),
      } as ConfigItem,
    ];
  }
}

export function orderStatusReportFilter(orderStatus: string | string[]): ReportFilters | undefined {
  // config could be an array (Sheets) or a string (DS)
  const status = Array.isArray(orderStatus) ? orderStatus.join(',') : orderStatus;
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
