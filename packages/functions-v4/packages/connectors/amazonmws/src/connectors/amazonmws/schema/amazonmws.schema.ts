import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {AmazonMwsAccount} from '../../../amazonmws.account';

export class AmazonMwsConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: AmazonMwsAccount): string | null {
    // TODO: Add account / subaccount currency
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: AmazonMwsAccount) {
    // TODO fix schema if needed
    const schema = await super.schema(req, forceAdmin);
    schema.push({
      name: 'reason_',
      tables: ['returns'],
      label: 'Return Reason',
      description: 'Readable Return Reason',
      dataType: 'STRING',
      dependencies: ['Return_reason'],
      semantics: {
        conceptType: 'DIMENSION',
        semanticGroup: 'TEXT',
      },
      faker: {
        class: 'CUSTOM',
        customCsv:
          'apparel too large, apparel too small, did not like color, accidental order, better price available, changed mind, damaged during shipping, defective or does not work, incompatible or not useful, incorrect item recieved, missing parts or accessories, no longer needed or wanted, not as described, performance or quality not adequate, unauthorized purchase',
        subclass: 'word',
      },
    });
    return schema;
  }
}
