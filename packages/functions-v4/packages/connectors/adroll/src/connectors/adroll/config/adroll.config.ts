import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {AdRollAccount} from '../../../adroll.account';
import {accountsService} from '@pma-functions/core/src/services';
import * as httpErrors from 'http-errors';

export class AdRollConnectorConfig extends ConnectorConfig {
  mainKeys = ['eid'];

  async config(account: AdRollAccount) {
    // TODO: Add config
    let advertisables = account.advertisables || [];
    try {
      advertisables = await this.advertisables(account.token);
      await accountsService.update(this.provider.id(account), {advertisables});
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
      },
    ];
  }

  getName(account: AdRollAccount, config: any) {
    // TODO

    const accounts = account.advertisables || [];
    const adAccount = accounts.find(a => a.eid === config[this.configMainKey]);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.adAccountName(adAccount);
  }
}
