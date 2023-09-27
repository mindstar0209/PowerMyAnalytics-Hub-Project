import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {SnapchatAccount} from '../../../snapchat.account';
import * as httpErrors from 'http-errors';
import {Schema, SchemaItem} from '@pma/shared/types/connector';

export class SnapchatConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: SnapchatAccount): string | null | string[] {
    if (config?.currency) {
      return config.currency;
    }

    if (account && config && config.ad_account) {
      const relevantAccountIds = config.ad_account as unknown as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts = account.adAccounts ?? [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new httpErrors.BadRequest('Can not access one or more of these snapchat accounts. Please reconnect. | ');
      }

      return accounts.map(a => a.currency);
    }

    return null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: SnapchatAccount) {
    //Add currency field
    schema.push({
      name: 'currency',
      label: 'Currency',
      description: 'The currency of the account',
      dataType: 'STRING',
      dependencies: ['ad_account'],
      semantics: {
        conceptType: 'DIMENSION',
        semanticType: 'TEXT',
      },
    } as SchemaItem);

    return schema;
  }
}
