import * as fs from 'fs';
import * as path from 'path';
import {readableName} from '../snake-to-camel/readable-name';
import {DataConnector} from '../../connectors/base/base.connector';
import {sql} from '../../services/sql-database/sql-database.service';
import {admin} from '../../../firebase';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {SchemaItem} from '../../../../shared/types/connector';

function loadFileOrDefault(filePath: string, defaultValue: any): any {
  try {
    return JSON.parse(String(fs.readFileSync(filePath)))
  } catch (e) {
    return defaultValue;
  }
}

function listJoinTables(obj: Dictionary) {
  let tables = Object.keys(obj);
  tables.forEach(t => {
    if ('extra' in obj[t]) {
      tables = tables.concat(listJoinTables(obj[t].extra));
    }
  });
  return tables;
}

export const DEFAULT_LANG = 'en';


export async function createSchema(connector: DataConnector, language = DEFAULT_LANG): Promise<SchemaItem[]> {
  console.info('Create Schema', {language});

  const information = await sql.query(`SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME LIKE '${connector.type}_%' AND TABLE_SCHEMA = '${sql.database}'`);

  console.info(information.length, 'columns');


  const tables: Dictionary<Set<string>> = {};
  const comments: Dictionary<Array<string>> = {};
  information.forEach(row => {
    const table = row['TABLE_NAME'].replace(connector.type + '_', '');
    const colComments = row['COLUMN_COMMENT'].split(',');
    const typeForcer = colComments.find((c: string) => c.substr(0, 5) === 'type=');
    if (typeForcer) {
      row['DATA_TYPE'] = typeForcer.substr(5)
    }

    if (['double', 'int', 'bigint', 'float'].indexOf(row['DATA_TYPE'].toLowerCase()) > -1) {
      row['DATA_TYPE'] = 'double';
    }

    if (['char', 'varchar', 'text', 'enum', 'mediumtext'].indexOf(row['DATA_TYPE'].toLowerCase()) > -1) {
      row['DATA_TYPE'] = 'text';
    }


    const column = row['COLUMN_NAME'] + '|' + row['DATA_TYPE'];
    if (row['EXTRA'] !== 'auto_increment') {
      if (!(table in tables)) {
        tables[table] = new Set()
      }
      tables[table].add(column);
      if (!(column in comments)) {
        comments[column] = [];
      }
      comments[column] = comments[column].concat(colComments)
    }
  });

  const columnSets: any = {};
  Object.keys(tables).forEach(t => {
    tables[t].forEach(c => {
      if (!(c in columnSets)) {
        columnSets[c] = [];
      }
      columnSets[c].push(t);
    });
  });


  // Base ref
  const baseMetadataRef = admin.database().ref().child('schema').child(connector.type);

  // Try requested language
  let metadataRef = baseMetadataRef.child(language);
  let metadataSnapshot = await metadataRef.once('value');
  if (!metadataSnapshot.exists()) {
    // Try English
    metadataRef = baseMetadataRef.child(DEFAULT_LANG);
    const defaultMetadataRef = metadataRef;
    metadataSnapshot = await metadataRef.once('value');
    if (!metadataSnapshot.exists()) {
      // Try no language (TODO remove)
      metadataRef = baseMetadataRef;
      metadataSnapshot = await metadataRef.once('value');
      if (!metadataSnapshot.exists()) {
        metadataRef = defaultMetadataRef;
      }
    }
  }

  const metadata = metadataSnapshot.exists() ? metadataSnapshot.val() : {};


  let columns: any[] = [{
    name: 'configName',
    label: 'Entity Name',
    description: 'Individual page, profile, ads account or account for the data source.',
    tables: Object.keys(tables),
    dataType: 'STRING'
  }];
  columns.forEach(c => {
    const colMetadata = c.name in metadata ? metadata[c.name] : {};
    if (colMetadata.label) {
      c.label = colMetadata.label;
    }
    if (colMetadata.description) {
      c.description = colMetadata.description;
    }
  });


  Object.keys(columnSets).forEach(c => {
    const [name, colType] = c.split('|');
    const tableNames = columnSets[c].sort();
    const labelName = readableName(name);

    let schemaColumns: any = {'': colType};
    if (comments[c].includes('collection')) {
      schemaColumns = {key: 'text', value: 'double'}
    }

    Object.keys(schemaColumns).forEach(sc => {
      const type = schemaColumns[sc];

      const adjustedName = (sc ? name + '_' + sc : name).split('.').join('__');
      const colMetadata = adjustedName in metadata ? metadata[adjustedName] : {};

      const label = colMetadata.label ? colMetadata.label : (labelName + ' ' + readableName(sc)).trim();

      const o: any = {
        name: adjustedName,
        tables: tableNames,
        requestColumn: name,
        label,
        description: colMetadata.description ? colMetadata.description : (' ' + readableName(sc)).trim(),
        dataType: new Set(['date', 'datetime', 'text']).has(type) ? 'STRING' : 'NUMBER'
      };
      if (comments[c].includes('live')) {
        o.live = true;
      }
      if (comments[c].includes('hide')) { // Hides the field from the resulting schema
        o.hide = true;
      }
      if (comments[c].includes('collection')) {
        o.collection = true;
      }
      if (comments[c].includes('avg')) {
        o.defaultAggregationType = 'AVG';
      }

      if (type === 'date') {
        o.semantics = {
          conceptType: 'DIMENSION',
          semanticType: 'YEAR_MONTH_DAY',
          semanticGroup: 'DATETIME'
        }
      } else if (type === 'datetime') {
        o.semantics = {
          conceptType: 'DIMENSION',
          semanticType: 'YEAR_MONTH_DAY_HOUR',
          semanticGroup: 'DATETIME'
        }
      } else if (type === 'text' || comments[c].includes('dimension')) {
        o.semantics = {
          conceptType: 'DIMENSION',
          semanticType: type === 'text' ? 'TEXT' : 'NUMBER'
        };
        if (comments[c].includes('month')) {
          o.semantics.semanticType = 'YEAR_MONTH';
          o.semanticGroup = 'DATETIME';
        }
        if (comments[c].includes('image')) {
          o.semantics.semanticType = 'IMAGE';
        }
        if (comments[c].includes('url')) {
          o.semantics.semanticType = 'URL';
        }
        if (comments[c].includes('country')) {
          o.semantics.semanticType = 'COUNTRY';
        }
        if (comments[c].includes('country_code')) {
          o.semantics.semanticType = 'COUNTRY_CODE';
        }
        if (comments[c].includes('city')) {
          o.semantics.semanticType = 'CITY';
        }
        if (comments[c].includes('region')) {
          o.semantics.semanticType = 'REGION';
        }
        if (comments[c].includes('region_code')) {
          o.semantics.semanticType = 'REGION_CODE';
        }
        if (comments[c].includes('metro_code')) {
          // Create another field for the code
          const oCode = JSON.parse(JSON.stringify(o));
          oCode.name += '_code';
          oCode.label = oCode.label + ' Code';
          oCode.customSql = '`' + o.name + '` as `' + oCode.name + '`';
          oCode.semantics.semanticType = 'METRO_CODE';
          columns.push(oCode);
        }
      } else {
        o.semantics = {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
          semanticType: 'NUMBER'
        };
        if (comments[c].includes('percent')) {
          o.semantics.semanticType = 'PERCENT';
        }
        if (comments[c].includes('currency')) {
          o.semantics.semanticGroup = 'CURRENCY';
          o.semantics.semanticType = 'CURRENCY_USD';
        }
      }

      columns.push(o)
    });
  });


  const specialSchema: any[] = loadFileOrDefault(path.resolve(__dirname, 'schema/' + connector.type + '.json'), []);
  specialSchema.forEach(c => {
    const colMetadata = c.name in metadata ? metadata[c.name] : {};
    if (colMetadata.label) {
      c.label = colMetadata.label;
    }
    if (colMetadata.description) {
      c.description = colMetadata.description;
    }

    if (c.tables === true) {
      c.tables = Object.keys(tables);
    }
  });
  const colNames = new Set(specialSchema.map(c => c.name));
  columns = columns.filter(c => !colNames.has(c.name)).concat(specialSchema).filter(c => !c.hide);

  // Metadata from Database
  const columnsObject: Dictionary = {};
  columns.forEach(c => columnsObject[c.name] = c);


  const newMetadata: Dictionary<{ label: string, description: string, isHidden: boolean, isAdvanced: boolean }> = {};
  columns.forEach((c: any) => {
    newMetadata[c.name] = {
      label: c.label,
      description: c.description || '',
      isHidden: c.name in metadata ? ('isHidden' in metadata[c.name] ? Boolean(metadata[c.name].isHidden) : true) : true,
      isAdvanced: c.name in metadata ? Boolean(metadata[c.name].isAdvanced) : false,
    };

    delete c.labelName;
  });
  await metadataRef.set(newMetadata);

  // Add hidden flag on hidden columns
  columns.filter(c => newMetadata[c.name].isHidden).forEach(c => c.hidden = true);

  const tableAmount = Object.keys(tables).length;
  columns.forEach((c: any) => {
    if (c.collection) {
      c.label += ' [collection]';
    }

    if (c.tables.length !== tableAmount) {
      c.label += ' (' + c.tables.join(', ') + ')'
    }
  });

  columns = columns.concat([{
    name: 'Subscription',
    label: 'PMA Subscription ID',
    description: 'Used by Power My Analytics for billing and user-identification with our support staff.',
    tables: Object.keys(tables),
    dataType: 'STRING'
  }, {
    name: 'Trial',
    label: 'PMA Trial Status',
    description: 'Used by Power My Analytics to show trial as Active, Expired or number of days remaining.',
    tables: Object.keys(tables),
    dataType: 'STRING'
  }, {
    name: 'Payment',
    label: 'PMA Payment URL',
    description: 'Used by Power My Analytics to provide URL to activate your account, or to see the billing information.',
    tables: Object.keys(tables),
    dataType: 'STRING'
  }, {
    name: 'MinDate',
    label: 'PMA Minimum Cached Data Date',
    description: 'Used by Power My Analytics to indicate minimum cached data date.',
    tables: Object.keys(tables),
    dataType: 'STRING',
    semantics: {
      conceptType: 'DIMENSION',
      semanticType: 'YEAR_MONTH_DAY',
      semanticGroup: 'DATETIME'
    }
  }, {
    name: 'MaxDate',
    label: 'PMA Maximum Cached Data Date',
    description: 'Used by Power My Analytics to indicate maximum cached data date.',
    tables: Object.keys(tables),
    dataType: 'STRING',
    semantics: {
      conceptType: 'DIMENSION',
      semanticType: 'YEAR_MONTH_DAY',
      semanticGroup: 'DATETIME'
    }
  }]);

  Object.keys(connector.tablesJoin).forEach(mainTable => {
    const m = connector.tablesJoin[mainTable];
    const joins = listJoinTables(m);
    joins.forEach(t => {
      columns.forEach(c => {
        if (c.tables.indexOf(t) > -1 && c.tables.indexOf(mainTable) === -1) {
          if (!('join' in c)) {
            c.join = new Set();
          }
          c.join.add(mainTable);
        }
      });
    });
  });

  // Change "join" tables from Set to Array
  columns.filter(c => c.join).forEach(c => c.join = [...c.join]);

  console.info(columns.length, 'grouped columns');
  return columns;
}
