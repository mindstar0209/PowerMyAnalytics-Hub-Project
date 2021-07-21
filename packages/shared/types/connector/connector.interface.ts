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

export type ConfigItemOptions = { label: string, value: string }[];

export interface ActionableConfigItem {
  type: 'TEXTINPUT' | 'TEXTAREA' | 'SELECT_SINGLE' | 'SELECT_MULTIPLE' | 'CHECKBOX' | 'INFO';
  name: string;
  displayName: string;
  helpText?: string;
  default?: any;
  optional?: boolean;
  options?: ConfigItemOptions; // for SELECT_SINGLE, SELECT_MULTIPLE
  integrations?: { [key: string]: boolean };
  parameterControl?: { allowOverride: boolean };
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

export interface SchemaItem {
  name: string;
  tables: string[];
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
  formula?: string;
  hidden?: boolean;
  semantics?: {
    conceptType?: string;
    semanticType?: string;
    semanticGroup?: string;
  };
}
