import {Schema, SchemaItem} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {
  ConnectorSchema,
  DEFAULT_LANG,
  InitialPartialColumn,
  SchemaMetadataItem,
} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {FacebookAdsAccount, FacebookAdsSubAccount} from '../../../facebook.account';
import {
  accountReportTypes,
  attributionFields,
  attributionReportTypes,
  liveBreakdownsFields,
  liveBreakdownsFieldsSemanticType,
  utmFields,
  utmVariableMapping,
} from '../constants';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import * as httpErrors from 'http-errors';

export class FacebookAdsConnectorSchema extends ConnectorSchema {
  async applyMetadata(
    items: InitialPartialColumn[],
    metadata: Dictionary<SchemaMetadataItem>
  ): Promise<[InitialPartialColumn[], Dictionary<SchemaMetadataItem>]> {
    const [newItems, newMetadata] = await super.applyMetadata(items, metadata);
    //Facebook schema contains account and config related metadata, which we should keep
    return [newItems, {...metadata, ...newMetadata}];
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: FacebookAdsAccount) {
    const extractFormulas: any[] = [];
    const attributionTables = ['insights', 'campaign_insights', 'account_insights'];
    const formulaFields = new Set(schema.filter(f => f.formula).map(f => f.name));
    Object.entries(attributionFields).forEach(([key, fields]: any) => {
      fields.forEach((f: any) => {
        const dbFieldName = key + '_' + f.key;
        const name = dbFieldName.replace(/\./g, '__');
        if (!formulaFields.has(name)) {
          extractFormulas.push({field: key, name, ...f, tables: attributionTables});
        }
      });
    });
    // add account status field #2820
    schema.push({
      name: 'account_status',
      tables: attributionReportTypes.concat(accountReportTypes),
      label: 'Account Status',
      description: 'The account status.',
      dependencies: ['account'],
      dataType: 'STRING',
      semantics: {
        conceptType: 'DIMENSION',
        semanticType: 'TEXT',
      },
    });
    // Add custom conversions
    if (account && config) {
      const relevantAccountIds = new Set([...config.account]);

      const allAccounts = account.accounts || [];
      const fbAccounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (fbAccounts.length < relevantAccountIds.size) {
        throw new httpErrors.BadRequest(
          'Can not access one or more of these facebook accounts. Please reconnect. | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/reconnect-a-source-in-data-studio'
        );
      }
      const customTypes: Dictionary = {
        actions: '',
        action_values: ' Conversion Value',
      };
      fbAccounts.forEach((fbAccount: FacebookAdsSubAccount) => {
        if (fbAccount.custom) {
          Object.keys(fbAccount.custom).forEach(convId => {
            Object.keys(customTypes).forEach(type => {
              extractFormulas.push({
                name: type + '_' + convId,
                field: type,
                key: `offsite_conversion.custom.${convId}`,
                label: fbAccount.custom[convId] + customTypes[type],
                tables: attributionTables,
              } as unknown as SchemaItem);
            });
          });
          // Sum of all custom metrics
          schema.push({
            name: 'actions_custom_total_' + fbAccount.id,
            tables: attributionTables,
            label: 'Website Conversions ' + fbAccount.name,
            description: 'Sum of all custom metrics.',
            dataType: 'NUMBER',
            formula: Object.keys(fbAccount.custom)
              .map(c => `SUM(actions_${c})`)
              .join(' + '),
            semantics: {
              conceptType: 'METRIC',
              semanticGroup: 'NUMERIC',
            },
          });
        }
      });
      // Sum of all custom metrics for all selected accounts.
      schema.push({
        name: 'actions_custom_total',
        tables: attributionTables,
        label: 'Website Conversions',
        description: 'Sum of all custom metrics for all accounts.',
        dataType: 'NUMBER',
        formula: fbAccounts.map((c: any) => `SUM(actions_custom_total_${c.id})`).join(' + '),
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
        },
      });
    }
    // add Live Breakdowns to schema
    liveBreakdownsFields.forEach(breakdown => {
      schema.push({
        name: breakdown,
        requestColumn: breakdown,
        tables: attributionTables,
        label: readableName(breakdown),
        description: `Breakdown by ${readableName(breakdown)}.`,
        dataType: 'STRING',
        live: true,
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: liveBreakdownsFieldsSemanticType[breakdown] || 'TEXT',
        },
      });
    });
    // Add extraction formulas
    for (const extract of extractFormulas) {
      // Super complex formula:
      // const extractedValues = `REGEXP_EXTRACT(${extract.field}_raw, '${extract.key}":{(.*?)}')`;
      // const clickExtractionKey = 'CONCAT(click_attribution, \'d_click":"(.*?)"\')';
      // const viewExtractionKey = 'CONCAT(view_attribution, \'d_view":"(.*?)"\')';
      // const extractValue = (key: string) => `NARY_MAX(CAST(REGEXP_EXTRACT(${extractedValues}, ${key}) AS NUMBER), 0)`;
      // formula: `${extractValue(clickExtractionKey)} + ${extractValue(viewExtractionKey)}`,
      schema.push({
        name: extract.name,
        tables: attributionTables,
        label: extract.label,
        description: extract.description || '',
        dataType: 'NUMBER',
        live: extract.field === 'unique_actions',
        dependencies: [
          extract.field + '_raw',
          // 'click_attribution',
          // 'view_attribution',
        ],
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
        },
      });
    }
    // Create a dictionary
    const schemaDict: Dictionary = {};
    schema.forEach(item => (schemaDict[item.name] = item));
    // get the metadata and add the dummy data for the inner _raw fields
    const [_u, metadataDict] = await this.getMetadata(DEFAULT_LANG);
    // for each item in the schemaDict, add dummy data from metadataDict
    Object.entries(schemaDict).forEach(([name]) => {
      if (metadataDict[name] && 'dummy' in metadataDict[name]) {
        schemaDict[name].dummy = metadataDict[name].dummy;
      }
    });
    const addCostPerItem = (name: string, item: any) => {
      schemaDict[name] = {
        name: name,
        tables: item.tables,
        label: 'Cost per ' + item.label,
        description: 'Cost per ' + item.description,
        dataType: 'NUMBER',
        formula: `SUM(spend)/SUM(${item.name})`,
        dependencies: item.dependencies,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'CURRENCY',
          semanticType: 'CURRENCY_USD',
        },
      };
    };
    // Add actions cost
    Object.entries(schemaDict).forEach(([k, item]) => {
      ['actions', 'unique_actions', 'conversions'].forEach(type => {
        if (k.startsWith(type + '_')) {
          const costName = `cost_per_${type.slice(0, -1)}_type_` + k.slice(type.length + 1);
          addCostPerItem(costName, item);
        }
      });
    });
    // Other cost_per fields
    Object.entries(schemaDict).forEach(([k, item]: any) => {
      if (k.startsWith('cost_per_') && !item.formula) {
        let name = k.slice(9);
        if (name === 'outbound_click_outbound_click') {
          name = 'outbound_clicks_outbound_click';
        }
        if (name === 'unique_outbound_click_outbound_click') {
          name = 'unique_outbound_clicks_outbound_click';
        }
        if (name === 'thruplay_video_view') {
          name = 'video_thruplay_watched_actions_video_view';
        }
        if (name === '10_sec_video_view_video_view') {
          name = 'video_10_sec_watched_actions_video_view';
        }
        const nameS = name + 's';
        let otherItem = null;
        if (name in schemaDict) {
          otherItem = schemaDict[name];
        } else if (nameS in schemaDict) {
          otherItem = schemaDict[nameS];
        } else {
          console.info("Couldn't find a match for", k, name);
        }
        if (otherItem) {
          addCostPerItem(k, otherItem);
        }
      }
    });
    // add UTM dependencies - for fixing UTM variables in formatReportData #2651
    utmFields.forEach(f => {
      if (schemaDict[f]) {
        schemaDict[f].dependencies = Object.values(utmVariableMapping);
      }
    });
    // for creatives that not contain image_hash - use image url value in formatReportData #2786
    if (schemaDict['image_url']) {
      schemaDict['image_url'].dependencies = ['image_url_old'];
    }
    const newSchema = Object.values(schemaDict);

    if (config && config.currency) {
      newSchema.forEach(f => {
        if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
          f.semantics.semanticType = `CURRENCY_${config.currency}` as any;
        }
      });
    }

    return newSchema;
  }
}
