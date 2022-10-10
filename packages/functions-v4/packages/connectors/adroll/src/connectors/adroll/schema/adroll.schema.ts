import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {AdRollAccount} from '../../../adroll.account';

export class AdRollConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: AdRollAccount): string | null {
    // TODO: Add account / subaccount currency
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, account?: AdRollAccount) {
    // TODO fix schema if needed
    const schema = await super.schema(req, forceAdmin);
    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey];
      console.log('relevantAccountIds', relevantAccountIds);
      const allAccounts = req.accountSnapshot.get('advertisables') || [];
      const accounts = allAccounts.filter(({eid}) => relevantAccountIds.has(eid));
      if (accounts.length < relevantAccountIds.size) {
        throw new errors_1.BadRequestError('Can not access one or more of these adroll accounts. Please reconnect. | ');
      }
      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }
    return schema;
  }
}
