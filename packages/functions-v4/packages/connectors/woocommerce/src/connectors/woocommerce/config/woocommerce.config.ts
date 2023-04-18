import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {ConfigItem} from '@pma/shared/types/connector';
import {ReportFilters} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export class WooCommerceConnectorConfig extends ConnectorConfig {
  mainKeys = ['siteId'];
  isCurrencySupported = true;

  async config(account: WooCommerceAccount) {
    const wooCommerceOrderStatuses = [
      'completed',
      'pending',
      'processing',
      'on-hold',
      'cancelled',
      'refunded',
      'failed',
      'trash',
    ];

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'status',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: [
          {label: '>> Completed, Pending and Processing (Recommended)', value: 'completed,pending,processing'},
        ].concat(
          wooCommerceOrderStatuses.map(s => ({
            label: readableName(s),
            value: s,
          }))
        ),
      } as ConfigItem,
    ];
  }

  getName(account: WooCommerceAccount, config: any) {
    return account.token.name;
  }
}

export function statusReportFilter(orderStatus: string | string[]): ReportFilters | undefined {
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
        field: 'status',
        operator: 'in',
        value: [...statuses],
      },
    ],
  };
}
