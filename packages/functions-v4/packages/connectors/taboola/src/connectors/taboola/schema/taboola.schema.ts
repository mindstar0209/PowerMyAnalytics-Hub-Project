import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {TaboolaAccount} from '../../../taboola.account';
import {getAdAccounts} from '../reports/util';

export class TaboolaConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: TaboolaAccount): string | string[] | null {
    if (config?.currency) {
      return config.currency;
    }

    if (account && config && config.account_id) {
      const relevantAccountIds = config.account_id as any as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts = getAdAccounts(account.accounts ?? {});

      const relevantAccounts = allAccounts.filter(account => relevantAccountIds.has(account.id));

      if (relevantAccounts.length < relevantAccountIds.size) {
        throw new Error('Can not access one or more of these taboola accounts. Please reconnect. | ');
      }

      return relevantAccounts.map(a => a.currency);
    }

    return null;
  }
}
