export interface Connector {
  type: string;
  provider: string;
  title: string;
  color: { base: string, contrast: string, text?: string };
  logoName: string;
  integrations: {
    dataStudio: string;
    googleAnalytics: boolean;
    googleSheets: boolean;
  };
}

export interface ConfigItem {
  type: 'TEXTINPUT' | 'TEXTAREA' | 'SELECT_SINGLE' | 'SELECT_MULTIPLE' | 'CHECKBOX' | 'INFO';
  name: string;
  displayName: string;
  helpText: string;
  options?: { label: string, value: string }[]; // for SELECT_SINGLE, SELECT_MULTIPLE
  integrations?: { [key: string]: boolean };
  parameterControl?: { allowOverride: boolean };
}
