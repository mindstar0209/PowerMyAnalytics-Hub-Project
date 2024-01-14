import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {HubspotAccount, HubSpotCustomProperty} from '../../../hubspot.account';
import {HubspotPropertiesTypes} from '../constants';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';

export class HubspotConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: HubspotAccount): string | null {
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: HubspotAccount) {
    const customProperties: Dictionary<HubSpotCustomProperty[]> = (account as any)?.customproperties || [];

    Object.keys(HubspotPropertiesTypes).forEach(type => {
      // Custom properties
      (customProperties[type] || []).forEach((property: any) => {
        const colNameType = type === 'contacts' ? '' : type; // preserve "contacts" custom fields names
        const colName = 'custom_property_' + colNameType + '_' + property.name;

        const semantics = this.semantics(property.type);

        schema.push({
          name: colName,
          tables: [type],
          label: `${property.label} (${readableName(type)})`,
          description: property.description,
          requestColumn: colName,
          customSql: `TRIM('"' FROM JSON_EXTRACT(hubspot\`_${type}\`.\`custom\`, '$.${property.name}')) AS ${colName}`,
          dataType: semantics.dataType,
          semantics: semantics.semantics as any,
        });
      });
    });

    // custom objects
    const customObjects = (account as any)?.customObjects || {};
    const customObjectsTables = Object.keys(customObjects);

    if (customObjectsTables.length) {
      customObjectsTables.forEach(t => {
        const customObject = customObjects[t];
        const table = customObject.name;
        customObject.properties.forEach((property: any) => {
          const colName = `${t}_${property.name}`;

          const semantics = this.semantics(property.type);

          schema.push({
            name: colName,
            tables: [t, 'custom_objects'],
            label: `${property.label} (${table})`,
            description: property.description,
            requestColumn: colName,
            dataType: semantics.dataType,
            semantics: semantics.semantics as any,
            live: true,
            customField: t,
          });
        });
      });
      // add custom objects tables to the "date" field and other common fields
      const commonFields = [
        'date',
        'dataFreshness',
        'hubspot_owner',
        // TODO v4 - do this differently - override db columns, add custom tables to date
        'year',
        'year_quarter',
        'month',
        'year_week',
        'quarter',
        'month_only',
        'week',
        'month_day',
        'day_of_week',
        'day_of_month',
        'date_actual',
        'hour',
      ];
      commonFields.forEach(f => {
        const ref = schema.find(s => s.name === f);
        if (ref) {
          ref.tables = ref.tables.concat(customObjectsTables);
        }
      });
    }

    const currency = this.getCurrency(config, account);

    if (currency) this.applyCurrency(schema, {currency: currency}, account);

    return schema;
  }

  semantics(type: string) {
    switch (type) {
      case 'date':
      case 'datetime':
        return {
          dataType: 'STRING',
          semantics: {
            conceptType: 'DIMENSION',
            semanticGroup: 'DATETIME',
            semanticType: 'YEAR_MONTH_DAY',
          },
        };
      case 'number':
        return {
          dataType: 'NUMBER',
          semantics: {
            conceptType: 'METRIC',
            semanticGroup: 'NUMERIC',
            semanticType: 'NUMBER',
          },
        };
      default:
        return {
          dataType: 'STRING',
          semantics: {
            conceptType: 'DIMENSION',
            semanticType: 'TEXT',
          },
        };
    }
  }
}
