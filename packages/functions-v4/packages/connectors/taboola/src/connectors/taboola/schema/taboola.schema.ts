import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {TaboolaAccount} from '../../../taboola.account';

export class TaboolaConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: TaboolaAccount): string | null {
    // TODO: Add account / subaccount currency
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: TaboolaAccount) {
    // TODO fix schema if needed
    const schema = await super.schema(req, forceAdmin);
    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey];
      console.log('relevantAccountIds', relevantAccountIds);
      const allAccounts = this.accounts(req.accountSnapshot.get('accounts') || {});
      const accounts = Object.keys(allAccounts).filter(a => relevantAccountIds.has(a));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these taboola accounts. Please reconnect. | ');
      }
      this.accountSchemaCurrency(
        schema,
        accounts.map(a => allAccounts[a])
      );
    }
    return schema;
  }
}
