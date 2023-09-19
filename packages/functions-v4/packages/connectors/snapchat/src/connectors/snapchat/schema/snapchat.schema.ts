import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {SnapchatAccount} from '../../../snapchat.account';

export class SnapchatConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: SnapchatAccount): string | null {
    // TODO: Add account / subaccount currency
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: SnapchatAccount) {
    // TODO fix schema if needed
    const schema = await super.schema(req, forceAdmin);
    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey];
      console.log('relevantAccountIds', relevantAccountIds);
      const allAccounts = req.accountSnapshot.get('adAccounts') || [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these snapchat accounts. Please reconnect. | ');
      }
      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }
    // Add currency field
    schema.push({
      name: 'currency',
      tables: this.reportTypes,
      label: 'Currency',
      description: 'The currency of the account',
      dataType: 'STRING',
      dependencies: [this.configMainKey],
      semantics: {
        conceptType: 'DIMENSION',
        semanticType: 'TEXT',
      },
    });
    return schema;
  }
}
