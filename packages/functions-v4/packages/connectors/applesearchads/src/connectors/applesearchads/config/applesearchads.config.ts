import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {accountsService} from '@pma-functions/core/src/services';
import {AppleSearchAdsAPIClient} from '../../../api/applesearchads.api';

export class AppleSearchAdsConnectorConfig extends ConnectorConfig {
  async config(account: AppleSearchAdsAccount, live = false) {
    const client = new AppleSearchAdsAPIClient(account);

    const campaigns = super.config(account);
    if (live) {
      const campaigns = await client.getCampaigns();
      await accountsService.update(accountsService.id(account), {campaigns});
    }
    return campaigns;
  }
}
