import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {FacebookAdsAccount} from '../../../facebook.account';

export class FacebookAdsConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: FacebookAdsAccount): string | null {
    // TODO: Add account / subaccount currency
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: FacebookAdsAccount) {
    // TODO fix schema if needed
    const schema = await super.schema(req, forceAdmin);
    const extractFormulas = [];
    const attributionTables = ['insights', 'campaign_insights', 'account_insights'];
    const formulaFields = new Set(schema.filter(f => f.formula).map(f => f.name));
    Object.entries(facebook_config_1.attributionFields).forEach(([key, fields]) => {
      fields.forEach(f => {
        const dbFieldName = key + '_' + f.key;
        const name = dbFieldName.replace(/\./g, 'TODO');
        if (!formulaFields.has(name)) {
          extractFormulas.push(Object.assign(Object.assign({field: key, name}, f), {tables: attributionTables}));
        }
      });
    });
    // add account status field #2820
    schema.push({
      name: 'account_status',
      tables: this.reportTypes,
      label: 'Account Status',
      description: 'The account status.',
      dependencies: [this.configMainKey],
      dataType: 'STRING',
      semantics: {
        conceptType: 'DIMENSION',
        semanticType: 'TEXT',
      },
    });
    // Add custom conversions
    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey];
      const allFbAccounts = req.accountSnapshot.get('accounts') || [];
      const fbAccounts = allFbAccounts.filter(({id}) => relevantAccountIds.has(id));
      if (fbAccounts.length < relevantAccountIds.size) {
        throw new BadRequestError(
          'Can not access one or more of these facebook accounts. Please reconnect. | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/reconnect-a-source-in-data-studio'
        );
      }
      const customTypes = {
        actions: '',
        action_values: ' Conversion Value',
      };
      fbAccounts.forEach(fbAccount => {
        if (fbAccount.custom) {
          Object.keys(fbAccount.custom).forEach(convId => {
            Object.keys(customTypes).forEach(type => {
              extractFormulas.push({
                name: type + '_' + convId,
                field: type,
                key: `offsite_conversion.custom.${convId}`,
                label: fbAccount.custom[convId] + customTypes[type],
                tables: attributionTables,
              });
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
        formula: fbAccounts.map(c => `SUM(actions_custom_total_${c.id})`).join(' + '),
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
        },
      });
    }
    // add Live Breakdowns to schema
    facebook_config_1.liveBreakdownsFields.forEach(breakdown => {
      schema.push({
        name: breakdown,
        requestColumn: breakdown,
        tables: attributionTables,
        label: (0, readable_name_1.readableName)(breakdown),
        description: `Breakdown by ${(0, readable_name_1.readableName)(breakdown)}.`,
        dataType: 'STRING',
        live: true,
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: facebook_config_1.liveBreakdownsFieldsSemanticType[breakdown] || 'TEXT',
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
    const schemaDict = {};
    schema.forEach(item => (schemaDict[item.name] = item));
    // get the metadata and add the dummy data for the inner _raw fields
    const [, metadataDict] = await this.schemaMaker.getMetadata(schema_maker_1.DEFAULT_LANG);
    // for each item in the schemaDict, add dummy data from metadataDict
    Object.entries(schemaDict).forEach(([name]) => {
      if (metadataDict[name] && 'dummy' in metadataDict[name]) {
        schemaDict[name].dummy = metadataDict[name].dummy;
      }
    });
    const addCostPerItem = (name, item) => {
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
    Object.entries(schemaDict).forEach(([k, item]) => {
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
    facebook_config_1.utmFields.forEach(f => {
      if (schemaDict[f]) {
        schemaDict[f].dependencies = Object.values(facebook_config_1.utmVariableMapping);
      }
    });
    // for creatives that not contain image_hash - use image url value in formatReportData #2786
    if (schemaDict['image_url']) {
      schemaDict['image_url'].dependencies = ['image_url_old'];
    }
    const newSchema = Object.values(schemaDict);
    this.fixSchemaCurrency(newSchema, req);
    return newSchema;
  }
}
