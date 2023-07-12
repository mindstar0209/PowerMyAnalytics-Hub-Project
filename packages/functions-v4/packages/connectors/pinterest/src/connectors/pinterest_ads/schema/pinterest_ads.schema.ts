import {Schema, SchemaItem} from '@pma/shared/types/connector';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {PinterestAccount} from '../../../pinterest.account';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {pinterestAdsAnalyticsActions} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as httpErrors from 'http-errors';

export class PinterestAdsConnectorSchema extends ConnectorSchema {
  legacyDateColumn = 'DATE';

  getCurrency(config?: Dictionary<string>, account?: PinterestAccount): null | string | string[] {
    if (config?.currency) {
      return config.currency;
    }

    if (account && config) {
      const relevantAccountIds = config.advertiser_id as unknown as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts = account.advertisers ?? [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new httpErrors.BadRequest(
          'You seem to not have access to one or more of these pinterest ads advertisers'
        );
      }

      return accounts.map(a => a.currency);
    }

    return null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: PinterestAccount) {
    // add "cost per action" formulas
    pinterestAdsAnalyticsActions.forEach(f => {
      schema.push({
        name: `${f}_COST_PER_ACTION`,
        tables: exports.pinterestAdsAttributionReportTypes,
        label: `Cost per ${readableName(f)}`,
        description: `Cost per ${readableName(f)}`,
        dataType: 'NUMBER',
        formula: `SUM(SPEND_IN_MICRO_DOLLAR)/SUM(TOTAL_${f})`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'CURRENCY',
          semanticType: 'CURRENCY_USD',
        },
      });
    });

    // add "ROAS" formulas
    pinterestAdsAnalyticsActions.forEach(f => {
      schema.push({
        name: `${f}_ROAS`,
        tables: exports.pinterestAdsAttributionReportTypes,
        label: `${readableName(f)} ROAS`,
        description: `The Total ${readableName(f)} ROAS, determined by Total 
        ${readableName(f)} Value divided by Spend.`,
        dataType: 'NUMBER',
        formula: `SUM(TOTAL_${f}_VALUE_IN_MICRO_DOLLAR)/SUM(SPEND_IN_MICRO_DOLLAR)`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
          semanticType: 'PERCENT',
        },
      });
    });

    //Add currency field
    schema.push({
      name: 'currency',
      label: 'Currency',
      description: 'The currency of the account',
      dataType: 'STRING',
      dependencies: ['advertiser_id'],
      semantics: {
        conceptType: 'DIMENSION',
        semanticType: 'TEXT',
      },
    } as SchemaItem);

    return schema;
  }
}
