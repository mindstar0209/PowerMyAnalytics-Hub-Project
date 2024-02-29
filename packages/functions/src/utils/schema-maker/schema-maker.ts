import * as fs from 'fs';
import * as path from 'path';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';
import {DataConnector} from '../../connectors/base/base.connector';
import {admin} from '../../firebase';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {SchemaItem} from '../../../../shared/types/connector';
import {cachedMethod} from '../../../../shared/utils/cached-method/cached-method';
import {isEqual} from 'lodash';
import {sql} from '../../services';

export const DEFAULT_LANG = 'en';

const NUMBER_FIELDS = new Set(['double', 'int', 'bigint', 'tinyint', 'float']);
const TEXT_FIELDS = new Set(['text', 'mediumtext', 'char', 'varchar', 'enum']);
const BOOLEAN_FIELDS = new Set(['boolean']);

// Added in the beginning, includes multi language support
const PRE_EXTRA_COLUMNS = [
  {
    name: 'configName',
    label: 'Entity Name',
    description: 'Individual page, profile, ads account or account for the data source.',
    dataType: 'STRING',
    semantics: {
      conceptType: 'DIMENSION',
      semanticType: 'TEXT',
    },
  },
];

// Added in the end, does not includes multi language support
const POST_EXTRA_COLUMNS = [
  {
    name: 'Subscription',
    label: 'PMA Subscription ID',
    description: 'Used by Power My Analytics for billing and user-identification with our support staff.',
    dataType: 'STRING',
  },
  {
    name: 'Trial',
    label: 'PMA Trial Status',
    description: 'Used by Power My Analytics to show trial as Active, Expired or number of days remaining.',
    dataType: 'STRING',
  },
  {
    name: 'Payment',
    label: 'PMA Payment URL',
    description:
      'Used by Power My Analytics to provide URL to activate your account, or to see the billing information.',
    dataType: 'STRING',
  },
  {
    name: 'MinDate',
    label: 'PMA Minimum Cached Data Date',
    description: 'Used by Power My Analytics to indicate minimum cached data date.',
    dataType: 'STRING',
    semantics: {
      conceptType: 'DIMENSION',
      semanticType: 'YEAR_MONTH_DAY',
      semanticGroup: 'DATETIME',
    },
  },
  {
    name: 'MaxDate',
    label: 'PMA Maximum Cached Data Date',
    description: 'Used by Power My Analytics to indicate maximum cached data date.',
    dataType: 'STRING',
    semantics: {
      conceptType: 'DIMENSION',
      semanticType: 'YEAR_MONTH_DAY',
      semanticGroup: 'DATETIME',
    },
  },
  {
    name: 'isInterpolated',
    label: 'PMA Is Interpolated?',
    description: 'Used by Power My Analytics to indicate whether lifetime data might be interpolated',
    dataType: 'BOOLEAN',
    semantics: {
      conceptType: 'BOOLEAN',
      semanticType: 'BOOLEAN',
      semanticGroup: 'BOOLEAN',
    },
  },
  {
    name: 'dataSource',
    label: 'Data Source',
    description: 'Data source title',
    dataType: 'STRING',
    semantics: {
      conceptType: 'DIMENSION',
      semanticType: 'TEXT',
    },
  },
  {
    name: 'dataSourceLogo',
    label: 'Data Source Logo',
    description: 'Data source logo',
    dataType: 'STRING',
    semantics: {
      conceptType: 'DIMENSION',
      semanticType: 'IMAGE',
    },
  },
];

export interface DBColumn {
  name: string;
  label: string;
  tables: string[];
  dataType: string;
  comments: Set<string>;
}

export class ConnectorSchema {
  metadataRef = admin.database().ref().child('schema').child(this.connector.type);
  customSchema = this.loadCustomSchema();
  customSchemaNames: Set<string> = new Set(this.customSchema.map((c: SchemaItem) => c.name));

  constructor(public connector: DataConnector, public ttl: number) {}

  static consolidateType(dataType: string): string {
    if (NUMBER_FIELDS.has(dataType.toLowerCase())) {
      return 'double';
    }

    if (TEXT_FIELDS.has(dataType.toLowerCase())) {
      return 'text';
    }
    if (BOOLEAN_FIELDS.has(dataType.toLowerCase())) {
      return 'boolean';
    }

    return dataType;
  }

  formatColumnName(name: string) {
    return name.split('.').join('__');
  }

  loadCustomSchema() {
    const schema: SchemaItem[] = loadFileOrDefault(
      path.resolve(__dirname, 'schema/' + this.connector.type + '.json'),
      []
    );
    schema.forEach(c => {
      c.name = this.formatColumnName(c.name);
    });

    return schema;
  }

  async dbColumns(isConsolidateDataTypes = true): Promise<DBColumn[]> {
    const query = `SELECT COLUMN_NAME, DATA_TYPE, GROUP_CONCAT(COLUMN_COMMENT SEPARATOR ",") as COLUMN_COMMENTS, GROUP_CONCAT(TABLE_NAME SEPARATOR ",") as TABLE_NAMES
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME LIKE '${this.connector.type}\\_%' AND TABLE_SCHEMA = '${sql.database}' AND COLUMN_NAME != "id"
    GROUP BY (COLUMN_NAME COLLATE utf8_bin)`;
    const dbColumns = await sql.query(query);

    return dbColumns.map(({COLUMN_NAME, DATA_TYPE, COLUMN_COMMENTS, TABLE_NAMES}) => {
      const comments: string[] = COLUMN_COMMENTS.split(',');
      const typeComment = comments.find(c => c.substr(0, 5) === 'type=');
      return {
        name: COLUMN_NAME,
        label: readableName(COLUMN_NAME),
        tables: TABLE_NAMES.split(',')
          .map((t: string) => t.replace(this.connector.type + '_', ''))
          .sort(),
        dataType: isConsolidateDataTypes
          ? ConnectorSchema.consolidateType(typeComment ? typeComment.substr(5) : DATA_TYPE)
          : DATA_TYPE,
        comments: new Set(comments),
      };
    });
  }

  buildColumns(dbColumns: DBColumn[]): Partial<SchemaItem>[] {
    const columns: Partial<SchemaItem>[] = Array.from(this.customSchema); // Copy array

    for (const c of dbColumns) {
      const noneFormattedName = c.name; // don't format requestColumn, only name
      c.name = this.formatColumnName(c.name);
      if (this.customSchemaNames.has(c.name)) {
        // For custom schema, we want to apply the correct set of tables from the database.
        const customColumn = this.customSchema.find(customColumn => customColumn.name === c.name)!;
        customColumn.dbTables = c.tables;
        continue;
      }

      let breakouts: any = {'': c.dataType};
      const isCollection = c.comments.has('collection');
      if (isCollection) {
        breakouts = {key: 'text', value: 'double'};
      }

      // TODO manually go over database fields with "hide" comment

      Object.entries(breakouts).forEach(([sc, type]) => {
        const column: Partial<SchemaItem> = {
          name: sc ? c.name + '_' + sc : c.name,
          requestColumn: noneFormattedName,
          label: sc ? c.label + ' ' + readableName(sc) : c.label,
          tables: c.tables,
          dataType: type === 'bigint' || type === 'double' ? 'NUMBER' : 'STRING',
        };

        if (c.comments.has('live')) {
          column.live = true;
        }
        if (c.comments.has('avg')) {
          column.defaultAggregationType = 'AVG';
        }
        if (isCollection) {
          column.collection = isCollection;
        }

        // Set semantics
        if (type === 'date') {
          column.semantics = {conceptType: 'DIMENSION', semanticType: 'YEAR_MONTH_DAY', semanticGroup: 'DATETIME'};
        } else if (type === 'datetime') {
          column.semantics = {conceptType: 'DIMENSION', semanticType: 'YEAR_MONTH_DAY_HOUR', semanticGroup: 'DATETIME'};
        } else if (c.comments.has('boolean')) {
          column.dataType = 'BOOLEAN';
          column.semantics = {conceptType: 'BOOLEAN', semanticType: 'BOOLEAN', semanticGroup: 'BOOLEAN'};
        } else if (type === 'text' || c.comments.has('dimension') || c.name.toLowerCase().endsWith('_id')) {
          column.semantics = {conceptType: 'DIMENSION', semanticType: type === 'text' ? 'TEXT' : 'NUMBER'};

          if (c.comments.has('month')) {
            column.semantics.semanticType = 'YEAR_MONTH';
            column.semantics.semanticGroup = 'DATETIME';
          }
          if (c.comments.has('day_of_week')) {
            column.semantics.semanticType = 'DAY_OF_WEEK';
            column.semantics.semanticGroup = 'DATETIME';
          }
          if (c.comments.has('day_of_month')) {
            column.semantics.semanticType = 'DAY';
            column.semantics.semanticGroup = 'DATETIME';
          }
          if (c.comments.has('hour')) {
            column.semantics.semanticType = 'HOUR';
            column.semantics.semanticGroup = 'DATETIME';
          }
          if (c.comments.has('week')) {
            column.semantics.semanticType = 'WEEK';
            column.semantics.semanticGroup = 'DATETIME';
          }
          if (c.comments.has('month_only')) {
            column.semantics.semanticType = 'MONTH';
            column.semantics.semanticGroup = 'DATETIME';
          }
          if (c.comments.has('year')) {
            column.semantics.semanticType = 'YEAR';
            column.semantics.semanticGroup = 'DATETIME';
          }
          if (c.comments.has('image')) {
            column.semantics.semanticType = 'IMAGE';
          }
          if (c.comments.has('url')) {
            column.semantics.semanticType = 'URL';
          }
          if (c.comments.has('country')) {
            column.semantics.semanticType = 'COUNTRY';
          }
          if (c.comments.has('country_code')) {
            column.semantics.semanticType = 'COUNTRY_CODE';
          }
          if (c.comments.has('city')) {
            column.semantics.semanticType = 'CITY';
          }
          if (c.comments.has('region')) {
            column.semantics.semanticType = 'REGION';
          }
          if (c.comments.has('region_code')) {
            column.semantics.semanticType = 'REGION_CODE';
          }
          // if (c.comments.has('metro')) {
          //   column.semantics.semanticType = 'METRO';
          // }

          if (c.comments.has('metro_code')) {
            // Create another field for the code
            const codeColumn: SchemaItem = JSON.parse(JSON.stringify(column));
            codeColumn.name += '_code';
            codeColumn.label = codeColumn.label + ' Code';
            codeColumn.customSql = '`' + column.name + '` as `' + codeColumn.name + '`';
            (codeColumn.semantics as any).semanticType = 'METRO_CODE';
            columns.push(codeColumn);
          }
        } else {
          column.semantics = {conceptType: 'METRIC', semanticGroup: 'NUMERIC', semanticType: 'NUMBER'};
        }

        // currency and percent relevant for both metrics and dimensions
        if (column.semantics && column.semantics.semanticType === 'NUMBER') {
          if (c.comments.has('percent')) {
            column.semantics.semanticType = 'PERCENT';
          }
          if (c.comments.has('duration')) {
            column.semantics.semanticType = 'DURATION';
          }
          if (c.comments.has('currency')) {
            column.semantics.semanticGroup = 'CURRENCY';
            column.semantics.semanticType = 'CURRENCY_USD';
          }
        }

        columns.push(column);
      });
    }

    return columns;
  }

  buildDateColumns(columns: Partial<SchemaItem>[]): Partial<SchemaItem>[] {
    // Date Types: https://developers.google.com/datastudio/connector/reference#semantictype
    // Date Formulas: https://support.google.com/datastudio/topic/7583292?hl=en&ref_topic=7019880
    const dateColumn = this.connector.dateColumn;
    const date = columns.find(c => c.name === dateColumn);

    if (!date) {
      return columns;
    }

    let dateColumns: Partial<SchemaItem>[] = [];

    // add date columns
    dateColumns = dateColumns.concat([
      {
        name: 'year',
        label: 'Year',
        formula: `TODATE(${dateColumn}, '%Y')`,
        dataType: 'STRING',
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'YEAR',
          semanticGroup: 'DATETIME',
        },
      },
      {
        name: 'year_quarter',
        label: 'Year Quarter',
        formula: 'CONCAT(REGEXP_EXTRACT(year, "^(.{4})"),quarter)',
        dataType: 'STRING',
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'YEAR_QUARTER',
          semanticGroup: 'DATETIME',
        },
      },
      {
        name: 'month',
        label: 'Year Month',
        formula: `TODATE(${dateColumn}, '%Y%m')`,
        dataType: 'STRING',
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'YEAR_MONTH',
          semanticGroup: 'DATETIME',
        },
      },
      {
        name: 'year_week',
        label: 'Year Week',
        formula: `YEARWEEK(${dateColumn})`,
        dataType: 'STRING',
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'YEAR_WEEK',
          semanticGroup: 'DATETIME',
        },
      },
      {
        name: 'quarter',
        label: 'Quarter',
        formula: `QUARTER(${dateColumn})`,
        dataType: 'STRING',
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'QUARTER',
          semanticGroup: 'DATETIME',
        },
      },
      {
        name: 'month_only',
        label: 'Month',
        formula: `TODATE(${dateColumn}, '%m')`,
        dataType: 'STRING',
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'MONTH',
          semanticGroup: 'DATETIME',
        },
      },
      {
        name: 'week',
        label: 'Week',
        formula: `WEEK(${dateColumn})`,
        dataType: 'STRING',
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'WEEK',
          semanticGroup: 'DATETIME',
        },
      },
      {
        name: 'month_day',
        label: 'Month Day',
        formula: `TODATE(${dateColumn}, '%m%d')`,
        dataType: 'STRING',
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'MONTH_DAY',
          semanticGroup: 'DATETIME',
        },
      },
      {
        name: 'day_of_week',
        label: 'Day Of Week',
        formula: `WEEKDAY(${dateColumn})`,
        dataType: 'STRING',
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'DAY_OF_WEEK',
          semanticGroup: 'DATETIME',
        },
      },
      {
        name: 'day_of_month',
        label: 'Day Of Month',
        formula: `TODATE(${dateColumn}, '%d')`,
        dataType: 'STRING',
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'DAY',
          semanticGroup: 'DATETIME',
        },
      },
    ]);

    // add date-hour columns
    if (date.semantics && date.semantics.semanticType === 'YEAR_MONTH_DAY_HOUR') {
      date.label = 'Date And Time';

      dateColumns = dateColumns.concat([
        {
          name: 'date_actual',
          label: 'Date',
          formula: `TODATE(${dateColumn}, '%Y%m%d')`,
          dataType: 'STRING',
          semantics: {
            conceptType: 'DIMENSION',
            semanticType: 'YEAR_MONTH_DAY',
            semanticGroup: 'DATETIME',
          },
        },
        {
          name: 'hour',
          label: 'Hour',
          formula: `TODATE(${dateColumn}, '%H')`,
          dataType: 'STRING',
          semantics: {
            conceptType: 'DIMENSION',
            semanticType: 'HOUR',
            semanticGroup: 'DATETIME',
          },
        },
      ]);
    }

    // filter out date fields that already exist in the connector (like month in facebook)
    const names = new Set(columns.map(c => c.name));
    dateColumns = dateColumns.filter(c => !names.has(c.name));

    return columns.concat(
      dateColumns.map(c => ({
        ...c,
        description: 'The dimension that determines how date-based data in a chart is handled.',
        tables: date.tables,
        join: date.join,
      })) as SchemaItem[]
    );
  }

  async getMetadata(lang: string): Promise<[admin.database.Reference, any]> {
    // Try requested language
    let metadataRef = this.metadataRef.child(lang);
    let metadataSnapshot = await metadataRef.once('value');
    if (!metadataSnapshot.exists()) {
      // Try default language
      metadataRef = this.metadataRef.child(DEFAULT_LANG);
      metadataSnapshot = await metadataRef.once('value');
    }
    const metadata = metadataSnapshot.exists() ? metadataSnapshot.val() : {};
    return [metadataRef, metadata];
  }

  async get(lang: string = DEFAULT_LANG, hideFields = true) {
    let columns: Partial<SchemaItem>[] = this.buildColumns(await this.dbColumns());
    const [metadataRef, metadata] = await this.getMetadata(lang);

    // Get tables from columns
    const tablesSet = new Set<string>();
    columns.forEach(c => (c.tables || ([] as string[])).forEach(t => tablesSet.add(t)));
    const tables = Array.from(tablesSet);

    // Adding pre-columns
    const preColumns = buildPreColumns(tables);
    columns = columns.concat(preColumns);

    // Set columns metadata
    columns.forEach(column => {
      const cData = metadata[column.name as string] || {};
      column.label = cData.label || column.label;
      column.description = cData.description || column.description || '';

      column.isPII = cData.isPII || undefined;

      // Include dummy data
      column.dummy = cData.dummy || undefined;
      column.faker = cData.faker || undefined;
    });

    // Metadata from Database
    /* Ideally the new metadata should start with empty object,
     * This is a temporary fix and was handle correctly in v4, with this fix it will not remove the old metric from the rtdb
     * We can remove the old metric from the rtdb manually
     */
    const newMetadata: Dictionary<{label: string; description: string; isHidden: boolean; isAdvanced: boolean}> = {
      ...metadata,
    };

    columns.forEach((c: any) => {
      newMetadata[c.name] = {
        ...metadata[c.name],
        label: c.label,
        description: c.description || '',
        isHidden:
          c.name in metadata ? ('isHidden' in metadata[c.name] ? Boolean(metadata[c.name].isHidden) : true) : true,
        isAdvanced: c.name in metadata ? Boolean(metadata[c.name].isAdvanced) : false,
      };

      delete c.labelName;
    });

    const formulaColumns = columns.filter(c => c.formula);

    // make all formula fields not hidden
    formulaColumns.forEach(c => (newMetadata[c.name as string].isHidden = false));

    // Make sure all formula fields dependencies are not hidden
    const notHiddenFormulas = new Set(
      formulaColumns
        .map(c => c.formula)
        .join(',')
        .split(/[^a-zA-Z0-9_]/g)
    );
    notHiddenFormulas.forEach(f => {
      // If a formula dependency is hidden, unhide it
      if (f in newMetadata && newMetadata[f].isHidden) {
        newMetadata[f].isHidden = false;
      }
    });

    // Update metadata in the database
    if (!isEqual(metadata, newMetadata)) {
      await metadataRef.set(newMetadata);
    }

    // Hide columns for regular users
    if (hideFields) {
      columns = columns.filter(c => !newMetadata[c.name as string].isHidden);
    }

    // Add label suffix
    columns.forEach((c: any) => {
      if (c.collection) {
        c.label += ' [collection]';
      }
      if (!c.tables) {
        c.tables = tables;
      }
      c.join = new Set();
    });

    // Setting tables join
    Object.keys(this.connector.tablesJoin).forEach(mainTable => {
      const m = this.connector.tablesJoin[mainTable] as Dictionary;
      const joins = new Set(listJoinTables(m));

      columns.forEach((c: any) => {
        if (!c.tables.includes(mainTable) && c.tables.some((t: string) => joins.has(t))) {
          c.join.add(mainTable);
        }
      });
    });

    // Change "join" tables from Set to Array
    columns.forEach((c: any) => (c.join = Array.from(c.join)));

    // Adding post-columns
    const postColumns = buildPostColumns(tables);
    columns = columns.concat(postColumns);

    // Adding date columns
    columns = this.buildDateColumns(columns);

    // Adding faker value
    columns.forEach((c: any) => {
      if (!c.faker && c.semantics) {
        const sem = c.semantics.semanticGroup + ' ' + c.semantics.semanticType;
        if (sem in fakerMapping) {
          c.faker = fakerMapping[sem];
        }
      }
    });

    return columns;
  }

  async getCached(lang: string = DEFAULT_LANG, hideFields = true, isCache = true) {
    const cacheName = this.connector.type + '-schema-' + lang + '-' + String(hideFields);
    return cachedMethod<SchemaItem[]>(cacheName, async () => this.get(lang, hideFields), isCache ? this.ttl : 0);
  }
}

export function buildPreColumns(tables: string[]) {
  return PRE_EXTRA_COLUMNS.map(c => ({...c, tables})) as SchemaItem[];
}

export function buildPostColumns(tables: string[]) {
  return POST_EXTRA_COLUMNS.map(c => ({...c, tables, join: []})) as SchemaItem[];
}

function loadFileOrDefault(filePath: string, defaultValue: any): any {
  try {
    return JSON.parse(String(fs.readFileSync(filePath)));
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

const fakerMapping: Dictionary = {
  'undefined URL': {class: 'internet', subclass: 'url'},
  'undefined TEXT': {class: 'lorem', subclass: 'word'},
  'undefined COUNTRY_CODE': {class: 'location', subclass: 'countryCode'},
  'undefined CITY': {class: 'location', subclass: 'city'},
  'undefined COUNTRY': {class: 'location', subclass: 'country'},
  'undefined IMAGE': {class: 'image', subclass: 'url'},
  'DATETIME MONTH': {class: 'date', subclass: 'month'},
};
