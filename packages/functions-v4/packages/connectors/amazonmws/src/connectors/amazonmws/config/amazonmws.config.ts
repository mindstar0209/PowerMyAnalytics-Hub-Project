import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {AmazonMwsAccount} from '../../../amazonmws.account';

export class AmazonMwsConnectorConfig extends ConnectorConfig {
  mainKeys = ['account_id'];

  async config(account: AmazonMwsAccount) {
    // TODO: Add config
    if (account.token.keys) {
      // #1663 added 2021-05-06
      throw new AuthorizationError(
        'Private developer keys are no longer allowed because of Amazon policy, Please reconnect to the account in the hub.'
      );
    }
    try {
      const marketplaces = await this.provider.userMarketplaces(account);
      await services_1.accountsService.update(this.provider.id(account), {marketplaces});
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
      },
    ];
  }
}
