import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {TikTokAccount} from '../../../tiktok.account';

export class TikTokConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: TikTokAccount): string | null {
    // TODO: Add account / subaccount currency
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: TikTokAccount) {
    // TODO fix schema if needed
    const schema = await super.schema(req, forceAdmin);
    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey];
      console.log('relevantAccountIds', relevantAccountIds);
      const allAccounts = req.accountSnapshot.get('advertisers') || [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these tiktok advertisers');
      }
      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }
    // Add extraction formulas
    const totalMetrics = tiktok_config_1.tiktokInAppEventMetrics.map(m => 'total_' + m); // there are two type of metrics - the total counts and the unique times, of actions
    for (const metric of Array.from(tiktok_config_1.tiktokInAppEventMetrics).concat(totalMetrics)) {
      let label, description;
      if (metric.startsWith('total_')) {
        label = 'Cost per ' + (0, readable_name_1.readableName)(metric.replace('total_', ''));
        description = label;
      } else {
        label = 'Cost per Unique ' + (0, readable_name_1.readableName)(metric);
        description = `The average cost for each unique ${(0, readable_name_1.readableName)(
          metric
        )} event that is attributed to your ads.`;
      }
      schema.push({
        name: `cost_per_${metric}`,
        tables: ['ads'],
        label: label,
        description: description,
        dataType: 'NUMBER',
        formula: `SUM(spend)/SUM(${metric})`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'CURRENCY',
          semanticType: 'CURRENCY_USD',
        },
      });
    }
    for (const metric of tiktok_config_1.tiktokInAppEventMetrics) {
      schema.push({
        name: `${metric}_rate`,
        tables: ['ads'],
        label: `Unique ${(0, readable_name_1.readableName)(metric)} Rate`,
        description: `The percentage of unique ${(0, readable_name_1.readableName)(
          metric
        )} events out of all app install events.`,
        dataType: 'NUMBER',
        formula: `SUM(${metric})/SUM(app_install) / 100`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
          semanticType: 'PERCENT',
        },
      });
    }
    for (const metric of tiktok_config_1.tiktokInAppEventTotalValueMetrics) {
      schema.push({
        name: `value_per_total_${metric}`,
        tables: ['ads'],
        label: `Value per ${(0, readable_name_1.readableName)(metric)}`,
        description: `Value per ${(0, readable_name_1.readableName)(metric)}`,
        dataType: 'NUMBER',
        formula: `SUM(total_${metric}_value)/SUM(total_${metric})`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
          semanticType: 'PERCENT',
        },
      });
    }
    return schema;
  }
}
