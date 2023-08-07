import {Schema, SchemaItem} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {TikTokAccount, TikTokSubAccount} from '../../../tiktok.account';
import * as httpErrors from 'http-errors';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';

// build formulas fields in schema
export const tiktokInAppEventMetrics: string[] = [
  'subscribe',
  'login',
  'launch_app',
  'add_to_wishlist',
  'view_content',
  'checkout',
  'registration',
  'purchase',
  'ratings',
];
const tiktokInAppEventTotalValueMetrics: string[] = [
  'subscribe',
  'add_to_wishlist',
  'view_content',
  'checkout',
  'purchase',
  'ratings',
];

export class TikTokConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: TikTokAccount): string | null | string[] {
    if (config?.currency) {
      return config.currency;
    }

    if (account && config) {
      const relevantAccountIds = config.account_id as unknown as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts = account.advertisers ?? [];
      const accounts = allAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new httpErrors.BadRequest('Can not access one or more of these tiktok advertisers');
      }
      return accounts.map((a: TikTokSubAccount) => a.currency);
    }
    return null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: TikTokAccount) {
    // Add extraction formulas
    const totalMetrics = tiktokInAppEventMetrics.map(m => 'total_' + m); // there are two type of metrics - the total counts and the unique times, of actions
    for (const metric of Array.from(tiktokInAppEventMetrics).concat(totalMetrics)) {
      let label, description;
      if (metric.startsWith('total_')) {
        label = 'Cost per ' + readableName(metric.replace('total_', ''));
        description = label;
      } else {
        label = 'Cost per Unique ' + readableName(metric);
        description = `The average cost for each unique ${readableName(metric)} event that is attributed to your ads.`;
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

    for (const metric of tiktokInAppEventMetrics) {
      schema.push({
        name: `${metric}_rate`,
        tables: ['ads'],
        label: `Unique ${readableName(metric)} Rate`,
        description: `The percentage of unique ${readableName(metric)} events out of all app install events.`,
        dataType: 'NUMBER',
        formula: `SUM(${metric})/SUM(app_install) / 100`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
          semanticType: 'PERCENT',
        },
      });
    }

    for (const metric of tiktokInAppEventTotalValueMetrics) {
      schema.push({
        name: `value_per_total_${metric}`,
        tables: ['ads'],
        label: `Value per ${readableName(metric)}`,
        description: `Value per ${readableName(metric)}`,
        dataType: 'NUMBER',
        formula: `SUM(total_${metric}_value)/SUM(total_${metric})`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
          semanticType: 'PERCENT',
        },
      });
    }

    //Add currency field
    schema.push({
      name: 'currency',
      label: 'Currency',
      description: 'The currency of the account',
      dataType: 'STRING',
      dependencies: ['account_id'],
      semantics: {
        conceptType: 'DIMENSION',
        semanticType: 'TEXT',
      },
    } as SchemaItem);

    return schema;
  }
}
