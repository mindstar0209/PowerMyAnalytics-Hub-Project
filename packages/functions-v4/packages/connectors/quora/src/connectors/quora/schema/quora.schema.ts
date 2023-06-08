import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import * as httpErrors from 'http-errors';
import {QuoraAccount} from '../../../quora.account';

export class QuoraConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: QuoraAccount): null | string | string[] {
    if (config?.currency) {
      return config.currency;
    }

    if (account && config) {
      const relevantAccountIds = config.account_id as unknown as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts = account.accounts ?? [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));

      if (accounts.length < relevantAccountIds.size) {
        throw new httpErrors.BadRequest('Can not access one or more of these quora accounts. Please reconnect. | ');
      }

      // changed from default - to normalize return value not to be single entity array as returned value
      return accounts.length < 2 ? accounts[0].currency : accounts.map(a => a.currency);
    }

    return null;
  }
}
