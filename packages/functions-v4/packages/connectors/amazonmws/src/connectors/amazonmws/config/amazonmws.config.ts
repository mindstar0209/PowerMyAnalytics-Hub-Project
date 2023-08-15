import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {accountsService} from '@pma-functions/core/src/services';
import * as httpErrors from 'http-errors';
import {ConfigItem} from '@pma/shared/types/connector';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';

export class AmazonMwsConnectorConfig extends ConnectorConfig {
  isCurrencySupported = true;

  async config(account: AmazonMWSAccount) {
    if (account.token.keys) {
      // #1663 added 2021-05-06
      throw new httpErrors.Unauthorized(
        'Private developer keys are no longer allowed because of Amazon policy, Please reconnect to the account in the hub.'
      );
    }

    try {
      const client = new AmazonMWSAPIClient(account, AmazonMWSAuth.sellingPartnerAPIClient(account));
      const marketplaces = await client.userMarketplaces();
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
