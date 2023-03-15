import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {accountsService} from '@pma-functions/core/src/services';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {ConfigItem} from '@pma/shared/types/connector';
import {WoocommerceAPIClient} from '../../../api/woocommerce.api';
import {ReportFilters} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

// export const woocommerceAuthenticationConfig: WooCommerceAuthenticationConfig = {
//   tokenHost: 'https://host',
//   tokenPath: '-',
//   apiUrl: '/wp-json/wc/v3/',
// };

export class WoocommerceConnectorConfig extends ConnectorConfig {
  async config(account: WoocommerceAccount) {
    const client = new WoocommerceAPIClient(account);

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

    const stores = await client.user();
    await accountsService.update(accountsService.id(account), {stores});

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
        field: 'status',
        operator: 'in',
        value: [...statuses],
      },
    ],
  };
}
