import {Schema} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';
import {HubspotAccount} from '../../../hubspot.account';

export class HubspotConnectorSchema extends ConnectorSchema {
  getCurrency(config?: Dictionary<string>, account?: HubspotAccount): string | null {
    // TODO: Add account / subaccount currency
    return config?.currency ?? account?.currency ?? null;
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: HubspotAccount) {
    // TODO fix schema if needed
    const schema = await super.schema(req, forceAdmin);
    if (req && 'accountSnapshot' in req) {
      const customProperties = req.accountSnapshot.get('customproperties') || [];
      Object.keys(hubspot_config_1.HubspotPropertiesTypes).forEach(type => {
        // Custom properties
        (customProperties[type] || []).forEach(property => {
          const colNameType = type === 'contacts' ? '' : type; // preserve "contacts" custom fields names
          const colName = 'custom_property_' + colNameType + '_' + property.name;
          const semantics = this.semantics(property.type);
          schema.push({
            name: colName,
            tables: [type],
            label: `${property.label} (${(0, readable_name_1.readableName)(type)})`,
            description: property.description,
            requestColumn: colName,
            customSql: `TRIM('"' FROM JSON_EXTRACT(\`${this.type}_${type}\`.\`custom\`, '$.${property.name}')) AS ${colName}`,
            dataType: semantics.dataType,
            semantics: semantics.semantics,
          });
        });
      });
      // custom objects
      const customObjects = req.accountSnapshot.get('customObjects') || {};
      const customObjectsTables = Object.keys(customObjects);
      if (customObjectsTables.length) {
        customObjectsTables.forEach(t => {
          const customObject = customObjects[t];
          const table = customObject.name;
          customObject.properties.forEach(property => {
            const colName = `${t}_${property.name}`;
            const semantics = this.semantics(property.type);
            schema.push({
              name: colName,
              tables: [t],
              label: `${property.label} (${table})`,
              description: property.description,
              requestColumn: colName,
              dataType: semantics.dataType,
              semantics: semantics.semantics,
              live: true,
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
      const currency = req.accountSnapshot.get('currency');
      this.accountSchemaCurrency(schema, [currency]);
    }
    return schema;
  }
}
