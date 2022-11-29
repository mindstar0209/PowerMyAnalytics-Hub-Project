import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {CriteoAccount} from '../../../criteo.account';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {criteoLiveBreakdowns} from '../constants';

export class CriteoConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: CriteoAccount): string | null {
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: CriteoAccount) {
    // add Live Breakdowns to schema
    criteoLiveBreakdowns.forEach(breakdown => {
      schema.push({
        name: breakdown,
        requestColumn: breakdown,
        tables: ['campaigns'],
        label: readableName(breakdown),
        description: `Statistics breakdown - ${breakdown}.`,
        dataType: 'STRING',
        live: true,
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'TEXT',
        },
      });
    });

    return schema;
  }
}
