import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {accountsService} from '@pma-functions/core/src/services';
import * as httpErrors from 'http-errors';
import {ConfigItem} from '@pma/shared/types/connector';
import {ReportFilter, ReportFilterConditionGroup} from '@pma/shared/types/filter/filter';

export class AmazonMwsConnectorConfig extends ConnectorConfig {
  isCurrencySupported = true;

  async config(account: AmazonMwsAccount) {
    const client = new AmazonMwsAPIClient(account);

    let marketplaces = account.marketplaces ?? [];

    if (account.token.keys) {
      // #1663 added 2021-05-06
      throw new httpErrors.Unauthorized(
        'Private developer keys are no longer allowed because of Amazon policy, Please reconnect to the account in the hub.'
      );
    }
    try {
      marketplaces = await client.userMarketplaces();
      await accountsService.update(accountsService.id(account), {marketplaces});
    } catch (e) {
      if (!account.marketplaces) {
        throw e;
      }
    }

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'status',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: [
          {label: '>> Shipped (Recommended)', value: 'Shipped'},
          {label: 'Pending', value: 'Pending'},
          {label: 'Complete', value: 'Complete'},
          {label: 'On Trial', value: 'On Trial'},
          {label: 'Cancelled', value: 'Cancelled'},
          {label: 'Shipping', value: 'Shipping'},
        ],
      } as ConfigItem,
    ];
  }
}

export function orderStatusReportFilters(status: string | string[]): ReportFilter | undefined {
  // config could be an array (Sheets) or a string (DS)
  status = Array.isArray(status) ? status.join(',') : status;
  if (!status) {
    return undefined;
  }

  const conditionGroups: ReportFilterConditionGroup[] = [
    {
      includeExclude: 'include',
      conditions: [
        {
          field: 'order_status',
          operator: 'in',
          value: status.split(','),
        },
      ],
    },
  ];

  if (status.includes('Shipped')) {
    // all "Shipped..." statuses
    conditionGroups.push({
      includeExclude: 'include',
      conditions: [
        {
          field: 'order_status',
          operator: 'startsWith',
          value: 'Shipped',
        },
      ],
    });
  }

  if (status.includes('Pending')) {
    // all "Pending..." statuses
    conditionGroups.push({
      includeExclude: 'include',
      conditions: [
        {
          field: 'order_status',
          operator: 'startsWith',
          value: 'Pending',
        },
      ],
    });
  }
  return {conditionGroups};
}
