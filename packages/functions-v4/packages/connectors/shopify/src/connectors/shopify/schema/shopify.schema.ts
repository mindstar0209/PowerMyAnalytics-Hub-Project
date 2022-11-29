import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {ShopifyAccount} from '../../../shopify.account';

export class ShopifyConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: ShopifyAccount): string | null {
    return config?.currency ?? account?.currency ?? null;
  }
}
