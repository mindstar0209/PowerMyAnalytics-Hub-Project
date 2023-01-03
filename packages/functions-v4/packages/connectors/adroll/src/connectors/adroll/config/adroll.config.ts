import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {AdRollAccount, AdRollSubAccount} from '../../../adroll.account';
import {accountsService} from '@pma-functions/core/src/services';
import * as httpErrors from 'http-errors';
import {AdRollAPIClient} from '../../../api/adroll.api';
import {ConfigItem} from '@pma/shared/types/connector/connector.interface';

export class AdRollConnectorConfig extends ConnectorConfig {
  mainKeys = ['eid'];
  isCurrencySupported = true;

  private adAccountName(adAccount: AdRollSubAccount) {
    return `${adAccount.name} (${adAccount.eid})`;
  }

  async config(account: AdRollAccount) {
    const client = new AdRollAPIClient(account);

    let advertisables = account.advertisables ?? [];
    try {
      advertisables = await client.advertisables();
      await accountsService.update(accountsService.id(account), {advertisables});
    } catch (e) {
      if (e instanceof httpErrors.Unauthorized || !account.advertisables) {
        throw e;
      }
    }
    return [
      {
        type: 'SELECT_SINGLE',
        name: 'eid',
        displayName: 'Advertisables',
        helpText: 'Select the advertisable you want to report on',
        options: advertisables.map(a => ({label: this.adAccountName(a), value: a.eid})),
      } as ConfigItem,
    ];
  }

  getName(account: AdRollAccount, config: any) {
    const accounts = account.advertisables ?? [];
    const adAccount = accounts.find(a => a.eid === config.eid);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.adAccountName(adAccount);
  }
}
