import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {BigCommerceAccount} from '../../../bigcommerce.account';

export class BigCommerceConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: BigCommerceAccount): string | null {
    return config?.currency ?? account?.currency ?? null;
  }
}
