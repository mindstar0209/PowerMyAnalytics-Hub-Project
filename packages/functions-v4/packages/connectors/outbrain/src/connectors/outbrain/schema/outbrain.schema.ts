import {Schema, SchemaItem} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {OutbrainAccount} from '../../../outbrain.account';
import * as httpErrors from 'http-errors';
import {readableName, validDBName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {OutbrainSubAccount} from '@pma/functions/src/connectors/outbrain/outbrain.connector';
import {outbrainCustomMetrics} from '../constants';

export class OutbrainConnectorSchema extends ConnectorSchema {
  outbrainPerformanceTypes: string[] = [
    'performance',
    'performance_publishers',
    'performance_platforms',
    'performance_geo',
    'performance_content',
  ];

  private formulas(prefix: string): SchemaItem[] {
    const currencySemantics: any = {
      conceptType: 'METRIC',
      semanticGroup: 'CURRENCY',
      semanticType: 'CURRENCY_USD',
    };
    const percentSemantics = {
      conceptType: 'METRIC',
      semanticGroup: 'NUMERIC',
      semanticType: 'PERCENT',
    };

    const validDBPrefix = validDBName(prefix);

    return [
      {
        name: `conversionRate${validDBPrefix}`,
        tables: this.outbrainPerformanceTypes,
        label: `Conversion Rate${prefix}`,
        description: `The average rate of conversions${prefix} from clicks per click.`,
        dataType: 'NUMBER',
        formula: `SUM(conversions${validDBPrefix})/SUM(clicks)`,
        semantics: percentSemantics,
      },
      {
        name: `viewConversionRate${validDBPrefix}`,
        tables: this.outbrainPerformanceTypes,
        label: `View Conversion Rate${prefix}`,
        description: `The average rate of view-through conversions${prefix} per viewable impression.`,
        dataType: 'NUMBER',
        formula: `SUM(viewConversions${validDBPrefix})/SUM(clicks)`,
        semantics: percentSemantics,
      },
      {
        name: `averageValue${validDBPrefix}`,
        tables: this.outbrainPerformanceTypes,
        label: `Average Value${prefix}`,
        description: `The average amount of money reported for conversions${prefix} from clicks.`,
        dataType: 'NUMBER',
        formula: `SUM(sumValue${validDBPrefix})/SUM(conversions${validDBPrefix})`,
        semantics: currencySemantics,
      },
      {
        name: `viewAverageValue${validDBPrefix}`,
        tables: this.outbrainPerformanceTypes,
        label: `View Average Value${prefix}`,
        description: `The average amount of money reported for view-through conversions${prefix}.`,
        dataType: 'NUMBER',
        formula: `SUM(viewSumValue${validDBPrefix})/SUM(viewConversions${validDBPrefix})`,
        semantics: currencySemantics,
      },
      {
        name: `totalAverageValue${validDBPrefix}`,
        tables: this.outbrainPerformanceTypes,
        label: `Total Average Value${prefix}`,
        description: `The average amount of money reported for all conversions${prefix}.`,
        dataType: 'NUMBER',
        formula: `SUM(totalSumValue${validDBPrefix})/SUM(totalConversions${validDBPrefix})`,
        semantics: currencySemantics,
      },
      {
        name: `cpa${validDBPrefix}`,
        tables: this.outbrainPerformanceTypes,
        label: `CPA${prefix}`,
        description: `The average CPA (Cost Per Acquisition) calculated for conversions${prefix} from clicks.`,
        dataType: 'NUMBER',
        formula: `SUM(spend)/SUM(conversions${validDBPrefix})`,
        semantics: currencySemantics,
      },
      {
        name: `totalCpa${validDBPrefix}`,
        tables: this.outbrainPerformanceTypes,
        label: `Total CPA${prefix}`,
        description: `The average CPA (Cost Per Acquisition) calculated for all conversions${prefix}.`,
        dataType: 'NUMBER',
        formula: `SUM(spend)/SUM(totalConversions${validDBPrefix})`,
        semantics: currencySemantics,
      },
      {
        name: `roas${validDBPrefix}`,
        tables: this.outbrainPerformanceTypes,
        label: `ROAS${prefix}`,
        description: `The ROAS${prefix}, determined by Sum Value${prefix} divided by Spend.`,
        dataType: 'NUMBER',
        formula: `SUM(sumValue${validDBPrefix})/SUM(spend)`,
        semantics: currencySemantics,
      },
      {
        name: `total_roas${validDBPrefix}`,
        tables: this.outbrainPerformanceTypes,
        label: `Total ROAS${prefix}`,
        description: `The Total ROAS${prefix}, determined by Total Sum Value${prefix} divided by Spend.`,
        dataType: 'NUMBER',
        formula: `SUM(totalSumValue${validDBPrefix})/SUM(spend)`,
        semantics: currencySemantics,
      },
    ];
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: OutbrainAccount) {
    // Add native formulas
    schema = schema.concat(this.formulas(''));

    if (account && config) {
      const relevantAccountIds = config.marketer_id as unknown as Set<string>;
      const allAccounts = account.marketers ?? [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new httpErrors.BadRequest('Can not access one or more of these outbrain marketers');
      }

      const customSet = new Set();
      accounts.forEach((account: OutbrainSubAccount) => {
        if (account.custom) {
          account.custom.forEach(convName => {
            if (!customSet.has(convName)) {
              // prevent duplicate custom metrics, the same custom names could be in multiple accounts
              customSet.add(convName);

              const convDBName = validDBName(convName);
              // add custom metrics
              outbrainCustomMetrics.forEach(key => {
                schema.push({
                  name: `${key}_${convDBName}`,
                  tables: this.outbrainPerformanceTypes,
                  label: `${readableName(key)} ${convName}`,
                  description: `${readableName(key)} ${convName}`,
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

    return schema;
  }
}
