
export interface Connector {
  type: string;
  title: string;
  color: { base: string, contrast: string };
  integrations: {
    dataStudio: boolean;
    googleAnalytics: boolean;
    googleSheets: boolean;
  };
}

