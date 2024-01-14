import {ConnectorColor} from '../../interfaces/connector-color';

export interface Connector {
  type: string;
  provider: string;
  subAccountKey?: string;
  title: string;
  description?: string;
  color: ConnectorColor;
  logoName: string;
  integrations: {
    dataStudio: string;
    dataStudioTemplate: string;
    googleAnalytics: boolean;
    googleSheets: boolean;
  };
}

export type ConfigItemOptions = {label: string; value: string | number}[];

export interface ActionableConfigItem {
  type: 'TEXTINPUT' | 'TEXTAREA' | 'SELECT_SINGLE' | 'SELECT_MULTIPLE' | 'CHECKBOX' | 'INFO';
  name: string;
  displayName: string;
  helpText?: string;
  default?: any;
  optional?: boolean;
  options?: ConfigItemOptions; // for SELECT_SINGLE, SELECT_MULTIPLE
  integrations?: {[key: string]: boolean};
  parameterControl?: {allowOverride: boolean};
}

export interface InfoListConfigItem {
  type: 'INFO_LIST';
  name: string;
  displayName: string;
  helpText?: string;
  options?: ConfigItemOptions;
  parameterControl?: any;
}

export type ConfigItem = ActionableConfigItem | InfoListConfigItem;

export type Schema = SchemaItem[];

export interface FakerType {
  class: string;
  subclass: string;
  customCsv: string; // Use when class == 'CUSTOM'
}

export interface DummyValue {
  mean: number;
  round: boolean;
  default?: {
    // Use when editing from the hub
    mean: number;
    round: boolean;
  };
}

export interface SchemaItem {
  name: string;
  tables: string[];
  dbTables?: string[]; // Some live fields which we define in the schema JSON files may not be present in all DB tables.
  join?: string[];
  requestColumn?: string;
  customSql?: string; // Will run this SQL rather than requestColumn
  label: string;
  description: string;
  dataType: string;
  dependencies?: string[];
  collection?: boolean;
  defaultAggregationType?: 'AVG' | 'SUM';
  live?: boolean;
  formula?: string; // https://support.google.com/datastudio/topic/7583292?hl=en&ref_topic=7019880
  hidden?: boolean;
  semantics: {
    conceptType?: 'METRIC' | 'DIMENSION';
    // https://developers.google.com/datastudio/connector/reference#semantictype
    semanticType?:
      | 'YEAR'
      | 'YEAR_QUARTER'
      | 'YEAR_MONTH'
      | 'YEAR_WEEK'
      | 'YEAR_MONTH_DAY'
      | 'YEAR_MONTH_DAY_HOUR'
      | 'YEAR_MONTH_DAY_SECOND'
      | 'QUARTER'
      | 'MONTH'
      | 'WEEK'
      | 'MONTH_DAY'
      | 'DAY_OF_WEEK'
      | 'DAY'
      | 'HOUR'
      | 'MINUTE'
      | 'DURATION'
      | 'COUNTRY'
      | 'COUNTRY_CODE'
      | 'CONTINENT'
      | 'CONTINENT_CODE'
      | 'SUB_CONTINENT'
      | 'SUB_CONTINENT_CODE'
      | 'REGION'
      | 'REGION_CODE'
      | 'CITY'
      | 'CITY_CODE'
      | 'METRO_CODE'
      | 'LATITUDE_LONGITUDE'
      | 'NUMBER'
      | 'PERCENT'
      | 'TEXT'
      | 'BOOLEAN'
      | 'URL'
      | 'HYPERLINK'
      | 'IMAGE'
      | 'IMAGELINK'
      | 'CURRENCY_USD';
    semanticGroup?: 'NUMERIC' | 'DATETIME' | 'GEO' | 'CURRENCY' | 'TEXT';
  };
  isPII?: boolean;
  faker?: FakerType;
  dummy?: DummyValue;
  customField?: string; // account related live fields
}
