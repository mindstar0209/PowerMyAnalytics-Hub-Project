import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {OutbrainAccount} from '../../../outbrain.account';

export class OutbrainConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: OutbrainAccount): string | null {
    // TODO: Add account / subaccount currency
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: OutbrainAccount) {
    // TODO fix schema if needed
    let schema = await super.schema(req, forceAdmin);
    // Add native formulas
    schema = schema.concat(this.formulas(''));
    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey];
      console.log('relevantAccountIds', relevantAccountIds);
      const allAccounts = req.accountSnapshot.get('marketers') || [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these outbrain marketers');
      }
      const customSet = new Set();
      accounts.forEach(account => {
        if (account.custom) {
          account.custom.forEach(convName => {
            if (!customSet.has(convName)) {
              // prevent duplicate custom metrics, the same custom names could be in multiple accounts
              customSet.add(convName);
              const convDBName = (0, readable_name_1.validDBName)(convName);
              // add custom metrics
              outbrain_config_1.outbrainCustomMetrics.forEach(key => {
                schema.push({
                  name: `${key}_${convDBName}`,
                  tables: outbrainPerformanceTypes,
                  label: `${(0, readable_name_1.readableName)(key)} ${convName}`,
                  description: `${(0, readable_name_1.readableName)(key)} ${convName}`,
                  dataType: 'NUMBER',
                  dependencies: ['custom'],
                  semantics: {
                    conceptType: 'METRIC',
                    semanticGroup: 'NUMERIC',
                    semanticType: 'NUMBER',
                  },
                });
              });
              // add custom formulas
              schema = schema.concat(this.formulas(` ${convName}`));
            }
          });
        }
      });
    }
    this.fixSchemaCurrency(schema, req);
    return schema;
  }
}
