import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {BigCommerceAccount} from '../../../bigcommerce.account';

export class BigCommerceConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: BigCommerceAccount): string | null {
    // TODO: Add account / subaccount currency
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: BigCommerceAccount) {
    // TODO fix schema if needed
    const schema = await super.schema(req, forceAdmin);
    if (req && 'accountSnapshot' in req) {
      const currency = req.accountSnapshot.get('currency');
      this.accountSchemaCurrency(schema, [currency]);
    }
    return schema;
  }
}
