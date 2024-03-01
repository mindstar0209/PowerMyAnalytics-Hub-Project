import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DummyValue, FakerType, Schema, SchemaItem} from '@pma/shared/types/connector';
import * as httpErrors from 'http-errors';
import {isEqual} from 'lodash';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {sql} from '@pma-functions/core/src/services';
import {FirebaseDatabase, Reference} from '@firebase/database-types';
import {ProviderAccountDocument} from '../../account.document';
import {currencies} from '@pma/shared/utils/currencies/currencies';
import {cachedMethod} from '@pma/shared/utils/cached-method/cached-method';
import {CompetitorInfo} from '@pma/shared/interfaces/competitor-info';

export const DEFAULT_LANG = 'en';
export const NUMBER_FIELDS = new Set(['double', 'int', 'bigint', 'tinyint', 'float']);
export const TEXT_FIELDS = new Set(['text', 'mediumtext', 'char', 'varchar', 'enum']);

export interface InformationSchemaColumn {
  name: string;
  tables: string[];
  dataType: string;
  comments: Set<string>;
}

export interface SchemaMetadataItem {
  label: string;
  description: string;
  isHidden: boolean;
  isAdvanced: boolean;
  isPII?: boolean; // Personally identifiable information
  competitors?: {
    [key: string]: CompetitorInfo;
  };
  faker?: FakerType;
  dummy?: DummyValue;
}

export type InitialPartialColumn = {
  name: string;
  label: string;
  semantics: SchemaItem['semantics'];
} & Partial<SchemaItem>;

const isColumnTypeNumber = (column: InitialPartialColumn) =>
  column.semantics && column.semantics.semanticType === 'NUMBER';

const schemaCommentMutations: Dictionary<(c: InitialPartialColumn) => void> = {
  live: column => (column.live = true),
  avg: column => (column.defaultAggregationType = 'AVG'),
  collection: column => (column.collection = true),
  boolean: column => (column.dataType = 'BOOLEAN'),
  dimension: column => {
    column.semantics.conceptType = 'DIMENSION';
  },
  month: column => {
    column.semantics.semanticType = 'YEAR_MONTH';
    column.semantics.semanticGroup = 'DATETIME';
  },
  image: column => (column.semantics.semanticType = 'IMAGE'),
  url: column => (column.semantics.semanticType = 'URL'),
  link: column => (column.semantics.semanticType = 'URL'), // HYPERLINK?
  country: column => (column.semantics.semanticType = 'COUNTRY'),
  country_code: column => (column.semantics.semanticType = 'COUNTRY_CODE'),
  city: column => (column.semantics.semanticType = 'CITY'),
  region: column => (column.semantics.semanticType = 'REGION'),
  region_code: column => (column.semantics.semanticType = 'REGION_CODE'),
  percent: column => {
    if (isColumnTypeNumber(column)) {
      column.semantics.semanticType = 'PERCENT';
    }
  },
  duration: column => {
    if (isColumnTypeNumber(column)) {
      column.semantics.semanticType = 'DURATION';
    }
  },
  currency: column => {
    if (isColumnTypeNumber(column)) {
      column.semantics.semanticGroup = 'CURRENCY';
      column.semantics.semanticType = 'CURRENCY_USD';
    }
  },
  metro_code: () => {
    // Has a special inline handler
  },
};

// Added in the beginning, includes multi language support
const PRE_EXTRA_COLUMNS = require('./columns.pre.json');

// Added in the end, does not includes multi language support
const POST_EXTRA_COLUMNS = require('./columns.post.json');

const NEVER_HIDDEN = new Set([].concat(PRE_EXTRA_COLUMNS, POST_EXTRA_COLUMNS).map((c: SchemaItem) => c.name));

export class ConnectorSchema {
  customSchemaNames: Set<string> = new Set(this.localCustomSchema.map(c => c.name));

  /* v3 used to have a single date column, now that we have a date column per report
  we would like to keep the old date column for backward compatibility */
  legacyDateColumn = 'date';

  ttl = 60 * 60 * 1000; // 1 hour

  constructor(
    private type: string,
    private database: FirebaseDatabase,
    private localCustomSchema: Schema,
    private reportsDates: Set<string>
  ) {}

  // Get the information schema for all the columns in all the tables that match this connector type as prefix
  async informationSchemaColumns(): Promise<any[]> {
    const query = `SELECT COLUMN_NAME, DATA_TYPE, GROUP_CONCAT(COLUMN_COMMENT SEPARATOR ",") as COLUMN_COMMENTS, GROUP_CONCAT(TABLE_NAME SEPARATOR ",") as TABLE_NAMES
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME LIKE '${this.type}\\_%' AND TABLE_SCHEMA = '${sql.database}' AND COLUMN_NAME != "id"
    GROUP BY (COLUMN_NAME COLLATE utf8_bin)`;
    return sql.query(query);
  }

  static consolidateType(dataType: string): string {
    if (NUMBER_FIELDS.has(dataType.toLowerCase())) {
      return 'number';
    }

    if (TEXT_FIELDS.has(dataType.toLowerCase())) {
      return 'text';
    }

    return dataType;
  }

  async columns(): Promise<InformationSchemaColumn[]> {
    const columns = await this.informationSchemaColumns();

    const TYPE_COMMENT = 'type=';

    return columns.map(({COLUMN_NAME, DATA_TYPE, COLUMN_COMMENTS, TABLE_NAMES}: Dictionary<string>) => {
      const comments: string[] = COLUMN_COMMENTS.split(',').filter(c => c !== '');
      const typeComment = comments.find(c => c.startsWith(TYPE_COMMENT));

      const dataType = ConnectorSchema.consolidateType(
        typeComment ? typeComment.substr(TYPE_COMMENT.length) : DATA_TYPE
      );
      const tables = TABLE_NAMES.split(',')
        .map(t => t.substr(this.type.length + 1))
        .sort(); // + 1 including underscore

      const commentsSet = new Set(comments.filter(c => !c.startsWith(TYPE_COMMENT)));
      return {name: COLUMN_NAME, tables: tables, dataType, comments: commentsSet};
    });
  }

  formatColumnName(name: string) {
    return name.replace(/\./g, '__');
  }

  columnsSchemaItems(informationColumns: InformationSchemaColumn[]): InitialPartialColumn[] {
    const columns = Array.from(this.localCustomSchema); // Copy array
    columns.unshift(...PRE_EXTRA_COLUMNS);

    for (const {name, dataType, comments, tables} of informationColumns) {
      const formattedName = this.formatColumnName(name);
      const formattedLabel = readableName(name);

      // Allows overwriting columns with local schema
      if (this.customSchemaNames.has(formattedName)) {
        // For custom schema, we want to apply the correct set of tables from the database.
        const customColumn = this.localCustomSchema.find(customColumn => customColumn.name === formattedName)!;
        customColumn.dbTables = tables;
        continue;
      }

      // Columns can break into multiple schema items, in the case of collections
      const breakouts: {id: string; type: string; label: string}[] = [];
      const isCollection = comments.has('collection');
      if (isCollection) {
        breakouts.push({id: `${formattedName}_key`, type: 'text', label: `${formattedLabel} Key`});
        breakouts.push({id: `${formattedName}_value`, type: 'number', label: `${formattedLabel} Value`});
      } else {
        breakouts.push({id: formattedName, type: dataType, label: formattedLabel});
      }

      for (const {id, type, label} of breakouts) {
        const dataType = type === 'number' ? 'NUMBER' : (type === 'boolean' ? 'BOOLEAN' : 'STRING');

        let semantics: SchemaItem['semantics'];
        if (dataType === 'NUMBER') {
          semantics = {conceptType: 'METRIC', semanticGroup: 'NUMERIC', semanticType: 'NUMBER'};
        } else if (dataType === 'BOOLEAN') {
          semantics = {conceptType: 'BOOLEAN', semanticGroup: 'BOOLEAN', semanticType: 'BOOLEAN'};
        } else {
          semantics = {conceptType: 'DIMENSION', semanticType: 'TEXT'};
        }

        if (id.toLowerCase().endsWith('_id')) {
          semantics.conceptType = 'DIMENSION';
        }

        const column: InitialPartialColumn = {
          name: id,
          requestColumn: name,
          label,
          tables,
          dataType,
          semantics,
        };

        if (type === 'date') {
          column.semantics = {conceptType: 'DIMENSION', semanticType: 'YEAR_MONTH_DAY', semanticGroup: 'DATETIME'};
        } else if (type === 'datetime') {
          column.semantics = {conceptType: 'DIMENSION', semanticType: 'YEAR_MONTH_DAY_HOUR', semanticGroup: 'DATETIME'};
        }

        // Perform all comment mutations if needed
        for (const comment of comments) {
          if (!(comment in schemaCommentMutations)) {
            throw new httpErrors.InternalServerError(`Comment '${comment}' not handled`);
          }
          schemaCommentMutations[comment](column);
        }

        // Metro code mutation is a bit more complicated, hence it is performed here:
        if (comments.has('metro_code')) {
          // Create another field for the code
          const codeColumn: SchemaItem = JSON.parse(JSON.stringify(column));
          codeColumn.name += '_code';
          codeColumn.label = codeColumn.label + ' Code';
          codeColumn.customSql = '`' + column.name + '` as `' + codeColumn.name + '`';
          codeColumn.semantics.semanticType = 'METRO_CODE';
          columns.push(codeColumn);
        }

        columns.push(column as SchemaItem);
      }
    }

    return columns;
  }

  dateSchemaItems(schemaItems: InitialPartialColumn[], dateColumn: string): SchemaItem[] {
    const date = schemaItems.find(c => c.name === dateColumn) as SchemaItem;

    if (!date) {
      return [];
    }

    const originalDateLabel = date.label;

    const prefix = dateColumn === this.legacyDateColumn ? '' : `${dateColumn}_`; // preserve legacy date column name
    const dateSettings: Dictionary = {
      year: {
        label: 'Year',
        formula: `TODATE(${dateColumn}, '%Y')`,
        semanticType: 'YEAR',
      },
      quarter: {
        label: 'Quarter',
        formula: `QUARTER(${dateColumn})`,
        semanticType: 'QUARTER',
      },
      year_quarter: {
        label: 'Year Quarter',
        formula: `CONCAT(REGEXP_EXTRACT(${prefix}year, "^(.{4})"),${prefix}quarter)`,
        semanticType: 'YEAR_QUARTER',
      },
      month: {
        label: 'Year Month',
        formula: `TODATE(${dateColumn}, '%Y%m')`,
        semanticType: 'YEAR_MONTH',
      },
      week: {
        label: 'Week',
        formula: `WEEK(${dateColumn})`,
        semanticType: 'WEEK',
      },
      year_week: {
        label: 'Year Week',
        formula: `YEARWEEK(${dateColumn})`,
        semanticType: 'YEAR_WEEK',
      },
      month_only: {
        label: 'Month',
        formula: `TODATE(${dateColumn}, '%m')`,
        semanticType: 'MONTH',
      },
      month_day: {
        label: 'Month Day',
        formula: `TODATE(${dateColumn}, '%m%d')`,
        semanticType: 'MONTH_DAY',
      },
      day_of_week: {
        label: 'Day Of Week',
        formula: `WEEKDAY(${dateColumn})`,
        semanticType: 'DAY_OF_WEEK',
      },
      day_of_month: {
        label: 'Day Of Month',
        formula: `TODATE(${dateColumn}, '%d')`,
        semanticType: 'DAY',
      },
    };

    // add date-hour columns
    if (date.semantics && date.semantics.semanticType === 'YEAR_MONTH_DAY_HOUR') {
      date.label = dateColumn === this.legacyDateColumn ? `Date And Time` : date.label; // preserve legacy date and other date fields label #3747

      dateSettings.date_actual = {
        label: 'Date',
        formula: `TODATE(${dateColumn}, '%Y%m%d')`,
        semanticType: 'YEAR_MONTH_DAY',
      };

      dateSettings.hour = {
        label: 'Hour',
        formula: `TODATE(${dateColumn}, '%H')`,
        semanticType: 'HOUR',
      };
    }

    const columnNames = new Set(schemaItems.map(({name}) => name));
    return (
      Object.entries(dateSettings)
        // filter out date fields that already exist in the connector (like month in facebook)
        .filter(([name]) => !columnNames.has(`${prefix}${name}`))
        .map(([name, {label, formula, semanticType}]) => {
          return {
            name: `${prefix}${name}`,
            label: dateColumn === this.legacyDateColumn ? label : `${label} (${originalDateLabel})`, // preserve legacy date formulas label #3747
            description: 'The dimension that determines how date-based data in a chart is handled.',
            formula,
            dataType: 'STRING',
            tables: date.tables,
            semantics: {
              conceptType: 'DIMENSION',
              semanticType: semanticType,
              semanticGroup: 'DATETIME',
            },
          };
        })
    );
  }

  async getMetadata(lang: string): Promise<[Reference, Dictionary<SchemaMetadataItem>]> {
    const metadataRootRef = this.database.ref().child('schema').child(this.type);
    // Try requested language
    let metadataRef = metadataRootRef.child(lang);
    let metadataSnapshot = await metadataRef.once('value');
    if (!metadataSnapshot.exists()) {
      // Try default language
      metadataRef = metadataRootRef.child(DEFAULT_LANG);
      metadataSnapshot = await metadataRef.once('value');
    }
    const metadata = metadataSnapshot.exists() ? metadataSnapshot.val() : {};
    return [metadataRef, metadata];
  }

  async applyMetadata(
    items: InitialPartialColumn[],
    metadata: Dictionary<SchemaMetadataItem>
  ): Promise<[InitialPartialColumn[], Dictionary<SchemaMetadataItem>]> {
    // Update items
    for (const item of items) {
      const data: any = metadata[item.name as string] || {};
      item.label = data.label || item.label;

      item.description = data.description || item.description || '';

      if (data.isPII) {
        item.isPII = data.isPII;
      }

      if (data.dummy) {
        item.dummy = data.dummy;
      }
      if (data.faker) {
        item.faker = data.faker;
      }
    }

    // Set up new metadata to update the database
    const newMetadata: Dictionary<SchemaMetadataItem> = {};
    for (const item of items) {
      // By default, fields are hidden
      let isHidden = item.hidden ?? true;
      if (item.name in metadata && 'isHidden' in metadata[item.name]) {
        isHidden = Boolean(metadata[item.name].isHidden);
      }
      if (NEVER_HIDDEN.has(item.name)) {
        isHidden = false;
      }
      newMetadata[item.name] = {
        ...metadata[item.name],
        label: item.label,
        description: item.description || '',
        isHidden,
        // By default, fields are not "advanced"
        isAdvanced: item.name in metadata ? Boolean(metadata[item.name].isAdvanced) : false,
      };
    }

    // Make sure all formulas and their dependencies are not hidden
    const formulas = items.filter(item => item.formula);
    formulas.forEach(({name}) => (newMetadata[name].isHidden = false));

    const formulaFields = Array.from(
      new Set(
        formulas
          .map(c => c.formula)
          .join(',')
          .split(/[^a-zA-Z0-9_]/g)
      )
    );
    formulaFields.filter(f => f in newMetadata).forEach(f => (newMetadata[f].isHidden = false));

    // Add none-internationalized items
    items.push(...POST_EXTRA_COLUMNS);

    return [items, newMetadata];
  }

  async customize(schema: Schema, config?: Dictionary<string>, account?: ProviderAccountDocument): Promise<Schema> {
    return schema;
  }

  async internationalize(
    items: InitialPartialColumn[],
    lang?: string,
    hideFields = true
  ): Promise<InitialPartialColumn[]> {
    const [metadataRef, metadata] = await this.getMetadata(lang || DEFAULT_LANG);

    const [newItems, newMetadata] = await this.applyMetadata(items, metadata);

    // Update metadata in the database
    if (!isEqual(metadata, newMetadata)) {
      await metadataRef.set(newMetadata);
    }

    // Must be done after metadataRef is updated
    for (const item of newItems) {
      if (item.collection) {
        item.label += ' [collection]';
      }
    }

    if (hideFields) {
      return newItems.filter(({name}) => !newMetadata[name]?.isHidden);
    }

    return newItems;
  }

  getCurrency(config?: Dictionary<string>, account?: ProviderAccountDocument): null | string | string[] {
    return config?.currency ?? null;
  }

  applyCurrency(items: InitialPartialColumn[], config: Dictionary<string>, account?: ProviderAccountDocument) {
    const currency = this.getCurrency(config, account);
    if (!currency) {
      return;
    }

    let semanticType: string;
    let semanticGroup = 'CURRENCY';

    const requestedCurrencies = Array.isArray(currency) ? currency : [currency];
    const currenciesSet = new Set(requestedCurrencies);
    if (currenciesSet.size === 1) {
      const currency = requestedCurrencies[0] as string;
      semanticType = currency in currencies ? `CURRENCY_${currency}` : 'CURRENCY_USD'; // not all currencies supported by DS
    } else {
      semanticGroup = 'NUMERIC';
      semanticType = 'NUMBER';
    }

    items.forEach(f => {
      if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
        (f.semantics as any).semanticGroup = semanticGroup;
        (f.semantics as any).semanticType = semanticType;
      }
    });
  }

  private inverseJoins(joins: Dictionary<string[]>) {
    // Instead of what can join to what, what can be joined to what
    const inverseJoins: Dictionary<Set<string>> = {};
    for (const [from, fields] of Object.entries(joins)) {
      for (const field of fields) {
        if (!(field in inverseJoins)) {
          inverseJoins[field] = new Set();
        }
        inverseJoins[field].add(from);
      }
    }
    return inverseJoins;
  }

  applyJoins(items: InitialPartialColumn[], joins: Dictionary<string[]>) {
    const inverseJoins = this.inverseJoins(joins);
    const joinsCache: Dictionary<Array<string>> = {};

    const tables = Object.keys(joins);
    for (const item of items) {
      if (!item.tables) {
        item.tables = tables;
      }
      const key = item.tables.join(',');
      if (!(key in joinsCache)) {
        const joinsTo = new Set<string>();
        for (const table of item.tables) {
          if (!(table in inverseJoins)) {
            continue;
          }
          for (const to of inverseJoins[table]) {
            joinsTo.add(to);
          }
        }
        joinsCache[key] = Array.from(joinsTo);
      }
      item.join = joinsCache[key];
    }
  }

  applyFaker(items: InitialPartialColumn[]) {
    const fakerMapping: Dictionary = {
      'undefined URL': {class: 'internet', subclass: 'url'},
      'undefined TEXT': {class: 'lorem', subclass: 'word'},
      'undefined COUNTRY_CODE': {class: 'location', subclass: 'countryCode'},
      'undefined CITY': {class: 'location', subclass: 'city'},
      'undefined COUNTRY': {class: 'location', subclass: 'country'},
      'undefined IMAGE': {class: 'image', subclass: 'url'},
      'DATETIME MONTH': {class: 'date', subclass: 'month'},
    };

    // Adding faker value
    for (const item of items) {
      if (!item.faker && item.semantics) {
        const sem = item.semantics.semanticGroup + ' ' + item.semantics.semanticType;
        if (sem in fakerMapping) {
          item.faker = fakerMapping[sem];
        }
      }
    }
  }

  async getConstantSchema(hideFields = true, lang?: string): Promise<SchemaItem[]> {
    const dbColumns = await this.columns();
    let schemaItems = this.columnsSchemaItems(dbColumns);

    schemaItems = await this.internationalize(schemaItems, lang, hideFields);

    // Add schema date columns
    for (const date of this.reportsDates) {
      const items = this.dateSchemaItems(schemaItems, date);
      schemaItems.push(...items);
    }

    return schemaItems as SchemaItem[];
  }

  async getCachedConstantSchema(hideFields = true, isCache = true, lang?: string): Promise<SchemaItem[]> {
    const cacheName = `schema-${hideFields}-${lang}`;
    const method = async () => this.getConstantSchema(hideFields, lang);
    const ttl = isCache ? this.ttl : 0;
    return cachedMethod<SchemaItem[]>(cacheName, method, ttl);
  }
}
