import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';

export class AppleSearchAdsConnectorConfig extends ConnectorConfig {
  async config(account: AppleSearchAdsAccount) {
    // TODO: Add config
    const config = super.accountConfig(account);
    if (isTasker) {
      const campaigns = await this.getCampaigns(account);
      await services_1.accountsService.update(this.provider.id(account), {campaigns});
    }
    return config;
  }
}
