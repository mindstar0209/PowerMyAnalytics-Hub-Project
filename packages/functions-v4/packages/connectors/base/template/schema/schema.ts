import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {__PROVIDER_NAME__Account} from '../../../__PROVIDER_TYPE__.account';

export class __CONNECTOR_NAME__ConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: __PROVIDER_NAME__Account): string | null {
    // TODO: Add account / subaccount currency
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: __PROVIDER_NAME__Account): Promise<Schema> {
    // TODO fix schema if needed
    __SCHEMA_CUSTOMIZE_FUNCTION__
  }
}